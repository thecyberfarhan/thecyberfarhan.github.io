// The desktop's scene: a lawn made of real grass blades under a deep blue sky, and the big plastic objects that stand
// in it. Everything is computed here: a small path tracer, no photos, no models.
//   meadow out.raw W H spp            the whole picture, lawn and sky (8-bit RGB)
//   meadow out.raw W H spp 1..8       one object floating above the lawn, nothing around it (RGBA, cropped); prints where the crop is and the spot on the ground below it
//   meadow out.raw W H spp lawn       the lawn with a see-through sky (RGBA)
//   meadow out.raw W H spp cloud1..9  one cloud on nothing (RGBA). W is wider than the picture, so clouds that stick out at the sides are whole
//   meadow out.raw W H spp sky        the sky without clouds
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <omp.h>
#define PI 3.14159265f
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { return (V){x, y, z}; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float s) { return v(a.x * s, a.y * s, a.z * s); }
static inline V had(V a, V b) { return v(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { return mul(a, 1 / len(a)); }
static inline V mix(V a, V b, float t) { return add(mul(a, 1 - t), mul(b, t)); }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float sm(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static inline float lum(V a) { return 0.25f * a.x + 0.65f * a.y + 0.10f * a.z; }
static inline float mf(float a, float b) { return a < b ? a : b; }
static inline float Mf(float a, float b) { return a > b ? a : b; }
// ---- random numbers
static __thread unsigned long long R = 88172645463325252ull;
static inline float rnd(void) { R ^= R << 13; R ^= R >> 7; R ^= R << 17; return (R >> 40) / 16777216.0f; }
static float hs(int x, int y, int z) { unsigned h = (unsigned)x * 374761393u + (unsigned)y * 668265263u + (unsigned)z * 1440662683u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffff) / 16777216.0f; }
static float n2(float x, float y) { int i = (int)floorf(x), j = (int)floorf(y); float a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (hs(i, j, 0) * (1 - a) + hs(i + 1, j, 0) * a) * (1 - b) + (hs(i, j + 1, 0) * (1 - a) + hs(i + 1, j + 1, 0) * a) * b; }

// ================================================================ the view and the light
static const V EYE = {0, 1.42f, 0};
static const float PITCH = 0.020f, FOCAL = 1.36f;            // FOCAL: distance to a picture one unit high
static V SUN, SUNC = {5.6f, 5.15f, 4.35f};
static V camera(float px, float py, float W, float H) { float x = (px - W / 2) / H, y = (H / 2 - py) / H; V d = v(x, y, FOCAL); float c = cosf(PITCH), s = sinf(PITCH); return norm(v(d.x, d.y * c + d.z * s, d.z * c - d.y * s)); }
static V skyc(V d) { float y = cl(d.y, 0, 1); V lo = v(0.27f, 0.54f, 0.98f), mi = v(0.045f, 0.21f, 0.80f), hi = v(0.006f, 0.052f, 0.36f); V c = mix(lo, mi, sm(-0.02f, 0.15f, y)); return mix(c, hi, sm(0.06f, 0.46f, y)); }

// ================================================================ clouds: heaps of balls with a cauliflower surface
typedef struct { V c; float r; } Ball;
typedef struct { V c; float r; int a, n; float base, fine; V lo; float cell; int nx, ny, nz; float *d, *T; } Cloud;
static V vmin3(V a, V b) { return v(mf(a.x, b.x), mf(a.y, b.y), mf(a.z, b.z)); } static V vmax3(V a, V b) { return v(Mf(a.x, b.x), Mf(a.y, b.y), Mf(a.z, b.z)); }
static Ball BL[6000]; static Cloud CD[40]; static int NB, NC;
static float worley(V p) { int i = (int)floorf(p.x), j = (int)floorf(p.y), k = (int)floorf(p.z); float m = 9; for (int c = -1; c <= 1; c++) for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { int x = i + a, y = j + b, z = k + c; V q = v(x + hs(x, y, z) - p.x, y + hs(x, y, z + 71) - p.y, z + hs(x, y, z + 143) - p.z); m = mf(m, dot(q, q)); } return sqrtf(m); }
// one heap: a solid row of cores from end to end (so no cloud is hollow or falls apart), then smaller balls climbing on top of them.
// lumps: how uneven the outline is, from 0 (one smooth dome) to 1 (towers and gaps)
static void cloud(float ax, float ay, float w, float h, float dist, int seed, float lumps) {
  Cloud *c = &CD[NC++]; c->a = NB; V mid = v(ax * dist, ay * dist, dist); float W2 = w * dist / 2, Hh = h * dist; c->base = mid.y; c->fine = 24.0f / dist * cl(31 / Hh, 1, 2.1f);   /* small clouds get smaller bumps */ float at[65];
  for (int i = 0; i <= 64; i++) { float u = i / 32.0f - 1, k = n2(u * 1.7f + seed * 7.7f, 3.3f) * 0.62f + n2(u * 4.3f + seed * 3.1f, 9.3f) * 0.38f; at[i] = powf(Mf(0, 1 - u * u), 0.58f) * (1 + (0.34f + 0.92f * sm(0.22f, 0.80f, k) - 1) * lumps); }
  for (int t = 0; t < 3; t++) { float o = at[0]; for (int i = 1; i < 64; i++) { float m = (o + 2 * at[i] + at[i + 1]) * 0.25f; o = at[i]; at[i] = m; } }   // no spikes
  #define TOP(u) at[(int)cl(((u) + 1) * 32 + 0.5f, 0, 64)]
  for (int i = 0; i < 34; i++) { float u = (i + 0.5f) / 17 - 1, top = Hh * TOP(u), r = Mf(Hh * 0.10f, top * 0.46f), x = u * (W2 - r); for (float y = r * 0.35f; ; y += r * 0.62f) { int last = y > top - r * 1.05f; float yy = last ? Mf(r * 0.35f, top - r * 1.05f) : y; BL[NB++] = (Ball){v(mid.x + x, mid.y + yy, mid.z + (hs(i, seed, 5) - 0.5f) * Hh * 0.2f), r}; if (last) break; } }
  int n = 70 + (int)(150 * w / 0.4f); if (n > 280) n = 280;
  for (int i = 0; i < n; i++) { float u = ((i + hs(i, seed, 1)) / n * 2 - 1) * 0.96f, top = TOP(u), r = Hh * (0.075f + 0.13f * powf(hs(i, seed, 2), 2)) * (0.6f + 0.7f * top), q = sqrtf(hs(i, seed, 3)), y = r * 0.4f + q * Mf(0, Hh * top - r * 1.0f); BL[NB++] = (Ball){v(mid.x + u * (W2 - r), mid.y + y, mid.z + (hs(i, seed, 4) - 0.62f) * Hh * 0.95f * (1.1f - q * 0.55f)), r}; }
  c->n = NB - c->a; c->c = v(mid.x, mid.y + Hh * 0.45f, mid.z); c->r = sqrtf(W2 * W2 + Hh * Hh * 0.5f) * 1.1f; }
static float ballD(const Cloud *c, V p) {
  float d = 1e9f, k = c->r * 0.045f; for (int i = c->a; i < c->a + c->n; i++) { float q = len(sub(p, BL[i].c)) - BL[i].r; float h = Mf(k - fabsf(d - q), 0) / k; d = mf(d, q) - h * h * k * 0.25f; }
  float s = c->fine; if (d < c->r * 0.2f) { V q = mul(p, s); d += ((worley(mul(q, 0.42f)) - 0.45f) * 1.25f + (worley(mul(q, 0.95f)) - 0.45f) * 0.80f + (worley(mul(q, 2.3f)) - 0.45f) * 0.36f + (worley(mul(q, 5.1f)) - 0.45f) * 0.17f) / s * 0.62f; }
  float flat = c->base - p.y + (n2(p.x * s * 0.7f, p.z * s) - 0.5f) * 0.55f / s, kk = c->r * 0.05f, hh = Mf(kk - fabsf(d - flat), 0) / kk; return Mf(d, flat) + hh * hh * kk * 0.25f; }
static float look(const Cloud *c, const float *g, V p, float out) { float x = (p.x - c->lo.x) / c->cell, y = (p.y - c->lo.y) / c->cell, z = (p.z - c->lo.z) / c->cell; int i = (int)floorf(x), j = (int)floorf(y), k = (int)floorf(z); if (i < 0 || j < 0 || k < 0 || i >= c->nx - 1 || j >= c->ny - 1 || k >= c->nz - 1) return out; x -= i; y -= j; z -= k; const float *q = g + (k * c->ny + j) * c->nx + i; int Y = c->nx, Z = c->nx * c->ny;
  return ((q[0] * (1 - x) + q[1] * x) * (1 - y) + (q[Y] * (1 - x) + q[Y + 1] * x) * y) * (1 - z) + ((q[Z] * (1 - x) + q[Z + 1] * x) * (1 - y) + (q[Z + Y] * (1 - x) + q[Z + Y + 1] * x) * y) * z; }
// the shape and the sunlight inside each cloud are worked out once, on a grid
static int ONLY = -1, NOCLOUD = 0;
static void bakeClouds(void) { for (int q = 0; q < NC; q++) { if (ONLY >= 0 && q != ONLY) continue; Cloud *c = &CD[q]; V lo = v(1e9f, 1e9f, 1e9f), hi = v(-1e9f, -1e9f, -1e9f); for (int i = c->a; i < c->a + c->n; i++) { V r = v(BL[i].r, BL[i].r, BL[i].r); lo = vmin3(lo, sub(BL[i].c, r)); hi = vmax3(hi, add(BL[i].c, r)); } float m = c->r * 0.05f; V M = v(m, m, m); c->lo = sub(lo, M); hi = add(hi, M); V e = sub(hi, c->lo); c->cell = e.x / 250; c->nx = 252; c->ny = (int)(e.y / c->cell) + 2; c->nz = (int)(e.z / c->cell) + 2; long n = (long)c->nx * c->ny * c->nz; c->d = malloc(n * 4); c->T = malloc(n * 4);
    #pragma omp parallel for schedule(dynamic, 1)
    for (int k = 0; k < c->nz; k++) for (int j = 0; j < c->ny; j++) for (int i = 0; i < c->nx; i++) c->d[(k * c->ny + j) * c->nx + i] = ballD(c, add(c->lo, mul(v(i, j, k), c->cell)));
    #pragma omp parallel for schedule(dynamic, 1)
    for (int k = 0; k < c->nz; k++) for (int j = 0; j < c->ny; j++) for (int i = 0; i < c->nx; i++) { V p = add(c->lo, mul(v(i, j, k), c->cell)); float od = 0, st = c->r * 0.014f; for (int a = 1; a <= 26; a++) od += sm(0.3f, -1.0f, look(c, c->d, add(p, mul(SUN, st * (a - 0.5f))), 1e9f) / (c->r * 0.016f)); float tau = od * 0.36f; c->T[(k * c->ny + j) * c->nx + i] = 0.56f * expf(-tau) + 0.44f * expf(-tau * 0.13f); } } }
static __thread float LEFT;   // render one cloud alone; LEFT is how much sky still shows through it
static V sky(V d, int fine) {
  V c = skyc(d); LEFT = 1; if (NOCLOUD) return c; if (d.y < -0.12f) return c; float Tr = 1; V L = v(0, 0, 0); int order[40], no = 0; for (int i = 0; i < NC; i++) order[no++] = i; for (int i = 1; i < no; i++) for (int j = i; j > 0 && CD[order[j]].c.z < CD[order[j - 1]].c.z; j--) { int t = order[j]; order[j] = order[j - 1]; order[j - 1] = t; }
  for (int oi = 0; oi < no && Tr > 0.01f; oi++) { const Cloud *q = &CD[order[oi]]; float b = dot(q->c, d), h = dot(q->c, q->c) - b * b; if (b < 0 || h > q->r * q->r || (ONLY >= 0 && order[oi] != ONLY)) continue; float half = sqrtf(q->r * q->r - h), t = b - half, e = b + half, st = q->r * 0.0065f, w = q->r * 0.010f; t += rnd() * st; float s = 24.0f / q->c.z * 13.0f; float hz = sm(90, 420, q->c.z) * 0.22f; V hc = skyc(v(d.x, 0.02f, d.z));
    for (int k = 0; k < 420 && t < e && Tr > 0.01f; k++) { V p = mul(d, t); float D = look(q, q->d, p, q->cell * 6); if (D > w * 2.5f) { t += Mf(D * 0.7f, st); continue; } if (fine > 1 && D > -w * 3) D += (worley(mul(p, s)) - 0.45f) * w * 1.5f; float rho = sm(0.6f, -1.0f, D / w); if (rho > 0.003f) { float a = 1 - expf(-rho * 0.55f), T = look(q, q->T, p, 1); float hg = cl((p.y - q->base) / (q->r * 0.5f), 0, 1); float ao = 0.55f + 0.45f * cl(T * 1.3f, 0, 1); V col = add(mul(v(1.04f, 1.01f, 0.965f), 0.92f * T), mul(v(0.50f, 0.66f, 0.94f), ao * (0.58f + 0.36f * hg))); col = mix(col, hc, hz); L = add(L, mul(col, a * Tr)); Tr *= 1 - a; } t += st; } }
  LEFT = Tr; return ONLY >= 0 ? L : add(mul(c, Tr), L); }
static V *ENV; enum { EW = 768, EH = 192 };
static V env(V d) { if (d.y < 0) return v(0.05f, 0.10f, 0.02f); float u = atan2f(d.x, d.z) / (2 * PI) + 0.5f; int x = (int)(u * EW) % EW, y = (int)(cl(d.y, 0, 0.9999f) * EH); return ENV[y * EW + x]; }

// ================================================================ triangles: grass and ground, in two levels of boxes
typedef struct { V a, e1, e2; float ha, hb, hc, seed; } Tri;
typedef struct { V lo, hi; int l, n; } Node;            // n > 0: leaf holding n items from l; else children l and l + 1
typedef struct { Tri *t; Node *nd; int nt, nn; } Mesh;
typedef struct { V p; float c, s, k, hue; int mesh; V lo, hi; } Inst;
static Mesh MS[8]; static Inst *IN; static int NI; static Node *TN; static int *TI;
static V vmin(V a, V b) { return v(mf(a.x, b.x), mf(a.y, b.y), mf(a.z, b.z)); } static V vmax(V a, V b) { return v(Mf(a.x, b.x), Mf(a.y, b.y), Mf(a.z, b.z)); }
static float area(V lo, V hi) { V d = sub(hi, lo); return d.x * d.y + d.y * d.z + d.z * d.x; }
static int OBJ; static float near_obj(float x, float z);
static float axis(V a, int k) { return k == 0 ? a.x : k == 1 ? a.y : a.z; }
static void build(Node *nd, int *nn, int me, int *ix, V *lo, V *hi, int a, int n, int leaf) {
  V L = v(1e9f, 1e9f, 1e9f), H = v(-1e9f, -1e9f, -1e9f), cl0 = L, ch = H; for (int i = a; i < a + n; i++) { L = vmin(L, lo[ix[i]]); H = vmax(H, hi[ix[i]]); V c = mul(add(lo[ix[i]], hi[ix[i]]), 0.5f); cl0 = vmin(cl0, c); ch = vmax(ch, c); }
  nd[me].lo = L; nd[me].hi = H; if (n <= leaf) { nd[me].l = a; nd[me].n = n; return; }
  float best = 1e30f; int bk = -1, bb = 0; enum { B = 14 };
  for (int k = 0; k < 3; k++) { float c0 = axis(cl0, k), c1 = axis(ch, k); if (c1 - c0 < 1e-7f) continue; V bl[B], bh[B]; int bc[B] = {0}; for (int i = 0; i < B; i++) { bl[i] = v(1e9f, 1e9f, 1e9f); bh[i] = v(-1e9f, -1e9f, -1e9f); }
    for (int i = a; i < a + n; i++) { int q = ix[i]; int b = (int)((0.5f * (axis(lo[q], k) + axis(hi[q], k)) - c0) / (c1 - c0) * (B - 0.001f)); bc[b]++; bl[b] = vmin(bl[b], lo[q]); bh[b] = vmax(bh[b], hi[q]); }
    for (int s = 1; s < B; s++) { V l1 = v(1e9f, 1e9f, 1e9f), h1 = v(-1e9f, -1e9f, -1e9f), l2 = l1, h2 = h1; int c = 0, d = 0; for (int i = 0; i < s; i++) if (bc[i]) { l1 = vmin(l1, bl[i]); h1 = vmax(h1, bh[i]); c += bc[i]; } for (int i = s; i < B; i++) if (bc[i]) { l2 = vmin(l2, bl[i]); h2 = vmax(h2, bh[i]); d += bc[i]; } if (!c || !d) continue; float co = area(l1, h1) * c + area(l2, h2) * d; if (co < best) { best = co; bk = k; bb = s; } } }
  int m = a + n / 2; if (bk >= 0) { float c0 = axis(cl0, bk), c1 = axis(ch, bk); int i = a, j = a + n - 1; while (i <= j) { int q = ix[i]; int b = (int)((0.5f * (axis(lo[q], bk) + axis(hi[q], bk)) - c0) / (c1 - c0) * (B - 0.001f)); if (b < bb) i++; else { ix[i] = ix[j]; ix[j--] = q; } } m = i; if (m == a || m == a + n) m = a + n / 2; }
  int c = *nn; *nn += 2; nd[me].l = c; nd[me].n = 0; build(nd, nn, c, ix, lo, hi, a, m - a, leaf); build(nd, nn, c + 1, ix, lo, hi, m, a + n - m, leaf); }
static void finish(Mesh *m) { int n = m->nt; V *lo = malloc(n * sizeof(V)), *hi = malloc(n * sizeof(V)); int *ix = malloc(n * sizeof(int)); for (int i = 0; i < n; i++) { Tri *t = &m->t[i]; V b = add(t->a, t->e1), c = add(t->a, t->e2); lo[i] = vmin(t->a, vmin(b, c)); hi[i] = vmax(t->a, vmax(b, c)); ix[i] = i; } m->nd = malloc(2 * n * sizeof(Node)); m->nn = 1; build(m->nd, &m->nn, 0, ix, lo, hi, 0, n, 4); Tri *t = malloc(n * sizeof(Tri)); for (int i = 0; i < n; i++) t[i] = m->t[ix[i]]; free(m->t); m->t = t; free(lo); free(hi); free(ix); }
static float ground(float x, float z) { float crest = 0.60f * sm(4, 19, z) + 0.30f * sm(8, 20, z) * sm(9, -11, x) - 0.05f * (z > 20 ? (z - 20) * (z - 20) * 0.35f : 0); return crest + 0.05f * (n2(x * 0.5f, z * 0.5f) - 0.5f) + 0.12f * (n2(x * 0.17f + 5, z * 0.17f) - 0.5f) * sm(2, 8, z); }
static void quad(Mesh *m, V a, V b, V c, V d, float h0, float h1, float s) { m->t[m->nt++] = (Tri){a, sub(b, a), sub(c, a), h0, h0, h1, s}; m->t[m->nt++] = (Tri){b, sub(d, b), sub(c, b), h0, h1, h1, s}; }
static void lawn(void) {
  // five different square metres of grass, each blade its own curve
  for (int q = 0; q < 5; q++) { Mesh *m = &MS[q]; int nb = 3000; m->t = malloc(nb * 8 * sizeof(Tri)); m->nt = 0; for (int i = 0; i < nb; i++) { float x = hs(i, q, 1) - 0.5f, z = hs(i, q, 2) - 0.5f; float cx = floorf(x * 13) / 13, cz = floorf(z * 13) / 13; float tuft = hs((int)(cx * 100), (int)(cz * 100), q + 9); float h = (0.12f + 0.17f * powf(hs(i, q, 3), 0.9f)) * (0.66f + 0.6f * tuft), a = hs(i, q, 4) * 2 * PI, w = 0.0046f + 0.0040f * hs(i, q, 5); float bend = h * (0.12f + 0.75f * powf(hs(i, q, 6), 1.7f)); V dir = v(cosf(a), 0, sinf(a)); dir = norm(add(dir, v(-0.35f, 0, 0.1f))); float tw = a + (hs(i, q, 7) - 0.5f) * 2.0f; V side = v(-sinf(tw), 0, cosf(tw)); V prevL = v(0, 0, 0), prevR = prevL; float ph = 0; int S = 4;
      for (int s = 0; s <= S; s++) { float t = (float)s / S; V p = v(x + dir.x * bend * t * t, h * (t - 0.22f * t * t * (bend / h)), z + dir.z * bend * t * t); float ww = w * (s == S ? 0.02f : 1 - 0.62f * t * t); V L = sub(p, mul(side, ww)), Rr = add(p, mul(side, ww)); if (s) { if (s == S) m->t[m->nt++] = (Tri){prevL, sub(prevR, prevL), sub(p, prevL), ph, ph, t, hs(i, q, 8)}; else quad(m, prevL, prevR, L, Rr, ph, t, hs(i, q, 8)); } prevL = L; prevR = Rr; ph = t; } } finish(m); }
  Mesh *g = &MS[5]; int gx = 110, gz = 90; g->t = malloc(gx * gz * 2 * sizeof(Tri)); g->nt = 0; for (int j = 0; j < gz; j++) for (int i = 0; i < gx; i++) { float x0 = -24 + 48.0f * i / gx, x1 = -24 + 48.0f * (i + 1) / gx, z0 = 30.0f * j / gz, z1 = 30.0f * (j + 1) / gz; V a = v(x0, ground(x0, z0), z0), b = v(x1, ground(x1, z0), z0), c = v(x0, ground(x0, z1), z1), d = v(x1, ground(x1, z1), z1); g->t[g->nt++] = (Tri){a, sub(b, a), sub(c, a), 0, 0, 0, -1}; g->t[g->nt++] = (Tri){b, sub(d, b), sub(c, b), 0, 0, 0, -1}; } finish(g);
  IN = malloc(9000 * sizeof(Inst)); NI = 0; IN[NI++] = (Inst){v(0, 0, 0), 1, 0, 1, 0, 5};
  for (float z = 1.6f; z < 25.5f; z += 0.70f) { float X = z * 0.80f + 2.2f; for (float x = -X; x < X; x += 0.70f) { int a = (int)(x * 50), b = (int)(z * 50); float px = x + (hs(a, b, 1) - 0.5f) * 0.4f, pz = z + (hs(a, b, 2) - 0.5f) * 0.4f, r = hs(a, b, 3) * 2 * PI; IN[NI++] = (Inst){v(px, ground(px, pz) - 0.008f, pz), cosf(r), sinf(r), 0.86f + 0.34f * hs(a, b, 4) + 0.22f * (n2(px * 0.45f, pz * 0.45f) - 0.5f), hs(a, b, 5), (int)(hs(a, b, 6) * 4.999f)}; if (OBJ) IN[NI - 1].k *= 1 - 0.55f * near_obj(px, pz); } }
  V *lo = malloc(NI * sizeof(V)), *hi = malloc(NI * sizeof(V)); TI = malloc(NI * sizeof(int)); for (int i = 0; i < NI; i++) { Node *r = &MS[IN[i].mesh].nd[0]; V L = v(1e9f, 1e9f, 1e9f), H = v(-1e9f, -1e9f, -1e9f); for (int c = 0; c < 8; c++) { V p = v(c & 1 ? r->hi.x : r->lo.x, c & 2 ? r->hi.y : r->lo.y, c & 4 ? r->hi.z : r->lo.z); V w = add(IN[i].p, mul(v(p.x * IN[i].c + p.z * IN[i].s, p.y, p.z * IN[i].c - p.x * IN[i].s), IN[i].k)); L = vmin(L, w); H = vmax(H, w); } lo[i] = L; hi[i] = H; TI[i] = i; } TN = malloc(2 * NI * sizeof(Node)); int nn = 1; build(TN, &nn, 0, TI, lo, hi, 0, NI, 1); }
typedef struct { float t, h, seed, hue; V n; int kind; } Hit;            // kind 0 nothing, 1 blade, 2 soil, 3 object
static inline int box(const Node *n, V o, V i, float tm, float *t0) { float a = (n->lo.x - o.x) * i.x, b = (n->hi.x - o.x) * i.x, c = (n->lo.y - o.y) * i.y, d = (n->hi.y - o.y) * i.y, e = (n->lo.z - o.z) * i.z, f = (n->hi.z - o.z) * i.z; float mn = Mf(Mf(mf(a, b), mf(c, d)), Mf(mf(e, f), 0)), mx = mf(mf(Mf(a, b), Mf(c, d)), mf(Mf(e, f), tm)); *t0 = mn; return mn <= mx; }
static int meshHit(const Mesh *m, V o, V d, float *tm, Hit *h, int any) {
  V i = v(1 / d.x, 1 / d.y, 1 / d.z); int st[64], sp = 0, got = 0; st[sp++] = 0; while (sp) { const Node *n = &m->nd[st[--sp]]; float q; if (!box(n, o, i, *tm, &q)) continue;
    if (n->n) { for (int k = n->l; k < n->l + n->n; k++) { const Tri *t = &m->t[k]; V p = cross(d, t->e2); float det = dot(t->e1, p); if (fabsf(det) < 1e-12f) continue; float inv = 1 / det; V s = sub(o, t->a); float u = dot(s, p) * inv; if (u < 0 || u > 1) continue; V w = cross(s, t->e1); float vv = dot(d, w) * inv; if (vv < 0 || u + vv > 1) continue; float tt = dot(t->e2, w) * inv; if (tt < 1e-4f || tt >= *tm) continue; if (any) return 1; *tm = tt; got = 1; h->t = tt; h->h = t->ha * (1 - u - vv) + t->hb * u + t->hc * vv; h->seed = t->seed; h->n = cross(t->e1, t->e2); } }
    else { float t1, t2; int a = box(&m->nd[n->l], o, i, *tm, &t1), b = box(&m->nd[n->l + 1], o, i, *tm, &t2); if (a && b) { if (t1 < t2) { st[sp++] = n->l + 1; st[sp++] = n->l; } else { st[sp++] = n->l; st[sp++] = n->l + 1; } } else if (a) st[sp++] = n->l; else if (b) st[sp++] = n->l + 1; } } return got; }
static int lawnHit(V o, V d, float tm, Hit *h, int any) {
  V i = v(1 / d.x, 1 / d.y, 1 / d.z); int st[64], sp = 0, got = 0; st[sp++] = 0; while (sp) { const Node *n = &TN[st[--sp]]; float q; if (!box(n, o, i, tm, &q)) continue;
    if (n->n) { const Inst *I = &IN[TI[n->l]]; V r = sub(o, I->p); float k = 1 / I->k; V lo = mul(v(r.x * I->c - r.z * I->s, r.y, r.z * I->c + r.x * I->s), k), ld = mul(v(d.x * I->c - d.z * I->s, d.y, d.z * I->c + d.x * I->s), k); if (meshHit(&MS[I->mesh], lo, ld, &tm, h, any)) { if (any) return 1; got = 1; V a = h->n; h->n = norm(v(a.x * I->c + a.z * I->s, a.y, a.z * I->c - a.x * I->s)); h->hue = I->hue; h->kind = I->mesh == 5 ? 2 : 1; } }
    else { float t1, t2; int a = box(&TN[n->l], o, i, tm, &t1), b = box(&TN[n->l + 1], o, i, tm, &t2); if (a && b) { if (t1 < t2) { st[sp++] = n->l + 1; st[sp++] = n->l; } else { st[sp++] = n->l; st[sp++] = n->l + 1; } } else if (a) st[sp++] = n->l; else if (b) st[sp++] = n->l + 1; } } return got; }

#include "meadow-objects.h"

// ================================================================ light paths
static V about(V n, float r1, float r2) { float a = 2 * PI * r1, s = sqrtf(r2); V u = norm(fabsf(n.x) > 0.5f ? cross(n, v(0, 1, 0)) : cross(n, v(1, 0, 0))), w = cross(n, u); return norm(add(add(mul(u, cosf(a) * s), mul(w, sinf(a) * s)), mul(n, sqrtf(1 - r2)))); }
static V sunray(void) { return norm(add(SUN, mul(v(rnd() - 0.5f, rnd() - 0.5f, rnd() - 0.5f), 0.032f))); }
static void nearest(V o, V d, Hit *h, int bare) { h->kind = 0; h->t = 60; if (!bare) lawnHit(o, d, 60, h, 0); float t = objHit(o, d, h->kind ? h->t : 60); if (t > 0) { h->t = t; h->kind = 3; } }
static V bladeCol(const Hit *h, V *trans) { float r = h->seed, q = h->hue; V root = v(0.008f, 0.032f, 0.005f), tip = mix(v(0.042f, 0.180f, 0.018f), v(0.128f, 0.310f, 0.034f), sm(0.30f, 0.98f, r)); if (r > 0.975f) tip = v(0.30f, 0.32f, 0.12f); tip = mul(tip, 0.82f + 0.36f * q); V c = mix(root, tip, powf(cl(h->h, 0, 1), 0.95f)); *trans = had(c, v(1.12f, 1.14f, 0.45f)); return c; }
// what one ray sees. first: whether this is the camera ray, which looks at the full-detail sky
typedef struct { V c; float a; } Look;
static __thread int MIRROR = 0; static int SEE = 0;   // SEE: the sky is left out
static V softsky(V d) { return d.y < 0 ? v(0.07f, 0.13f, 0.04f) : mul(mix(v(0.62f, 0.74f, 0.92f), v(0.40f, 0.56f, 0.90f), d.y), 0.92f); }
static Look trace(V o, V d);
static Look trace(V o, V d) {
  Look out = {v(0, 0, 0), 0}; V thr = v(1, 1, 1), L = v(0, 0, 0); int primary = 1, owned = 0, soft = 0; float glassA = 0;
  for (int b = 0; b < 6; b++) { Hit h; nearest(o, d, &h, OBJ && primary && !MIRROR);
    if (!h.kind) { if (primary && MIRROR) { L = add(L, had(thr, env(d))); break; } if (primary) { if (SEE) return out; if (OBJ) { if (glassA > 0) { out.a = glassA; } out.c = v(0.75f, 0.95f, 0.85f); return out; } L = add(L, had(thr, sky(d, 2))); } else L = add(L, had(thr, soft ? softsky(d) : env(d))); break; }
    V p = add(o, mul(d, h.t));
    if (h.kind == 3) { Mat m; V n = objNormal(p); objMat(p, &m); if (m.glass) { float nv = fabsf(dot(n, d)), F = 0.07f + 0.93f * powf(1 - nv, 2.8f); if (rnd() < F) { soft = 0; if (primary) { out.a = 1; owned = 1; } primary = 0; if (dot(n, d) > 0) n = mul(n, -1); { V hv = norm(sub(SUN, d)); float sp = powf(Mf(dot(hv, n), 0), 900) * 18; L = add(L, mul(had(thr, SUNC), sp)); } d = sub(d, mul(n, 2 * dot(n, d))); o = add(p, mul(d, 0.006f)); continue; } thr = had(thr, m.c); if (primary) glassA = 1 - (1 - glassA) * 0.93f; o = add(p, mul(d, 0.006f)); b--; if (++h.kind, rnd() < 0.002f) break; continue; }
      if (primary) { out.a = 1; owned = 1; } primary = 0; if (dot(n, d) > 0) n = mul(n, -1); if (m.e.x + m.e.y + m.e.z > 0) { L = add(L, had(thr, m.e)); }
      float nv = Mf(0, -dot(n, d)), F = m.metal ? 1 : 0.045f + 0.955f * powf(1 - nv, 5); F = m.metal ? 1 : F * m.gloss; V s = sunray(); float nl = dot(n, s); int vis = nl > 0 && !lawnHit(add(p, mul(n, 0.004f)), s, 60, &(Hit){0}, 1); float ov = vis ? objShade(add(p, mul(n, 0.004f)), s) : 0;
      if (nl > 0 && ov > 0) { V hv = norm(sub(s, d)); float e = m.metal ? 260 : 60 + 700 * m.gloss, sp = powf(Mf(dot(hv, n), 0), e) * (e + 8) / 34 * (m.metal ? 0.55f : 0.06f * m.gloss); L = add(L, had(thr, mul(SUNC, ov * nl * sp))); if (!m.metal) L = add(L, had(thr, had(m.c, mul(SUNC, ov * nl * (1 - F) / PI)))); }
      if (owned == 1 && !m.metal) { owned = 2; V r2 = norm(add(sub(d, mul(n, 2 * dot(n, d))), mul(v(rnd() - 0.5f, rnd() - 0.5f, rnd() - 0.5f), m.rough))); int keep = MIRROR; MIRROR = 1; V q = add(p, mul(n, 0.005f)); Look k = keep ? (Look){softsky(r2), 0} : trace(q, r2); MIRROR = keep; L = add(L, had(thr, mul(k.c, F))); thr = mul(thr, 1 - F); F = 0; }
      if (rnd() < F) { V r = sub(d, mul(n, 2 * dot(n, d))); r = norm(add(r, mul(v(rnd() - 0.5f, rnd() - 0.5f, rnd() - 0.5f), m.rough))); if (m.metal) thr = had(thr, m.c); d = r; soft = 0; } else { thr = had(thr, m.c); d = about(n, rnd(), rnd()); soft = 1; } o = add(p, mul(n, 0.005f)); continue; }
    V tr, c; if (h.kind == 2) { c = v(0.030f, 0.045f, 0.012f); tr = v(0, 0, 0); } else c = bladeCol(&h, &tr); if (dot(h.n, d) > 0) h.n = mul(h.n, -1); primary = 0;
    V s = sunray(); float nl = dot(h.n, s), an = fabsf(nl); float vis = lawnHit(add(p, mul(s, 0.002f)), s, 60, &(Hit){0}, 1) ? 0 : 1; if (vis > 0) vis = objShade(p, s) * (1 - 0.50f * sm(0.48f, 0.72f, n2(p.x * 0.16f + 3.7f, p.z * 0.30f + 1.2f)));
    if (vis > 0) { L = add(L, had(thr, had(nl > 0 ? c : tr, mul(SUNC, vis * an * 1.0f / PI * 1.25f)))); if (nl > 0 && h.kind == 1) { V hv = norm(sub(s, d)); L = add(L, mul(had(thr, SUNC), vis * nl * powf(Mf(dot(hv, h.n), 0), 30) * 0.075f)); } }
    int through = h.kind == 1 && rnd() < 0.42f; thr = had(thr, mul(through ? tr : c, 1.18f)); V nn = through ? mul(h.n, -1) : h.n; d = about(nn, rnd(), rnd()); soft = 0; o = add(p, mul(nn, 0.0012f)); if (lum(thr) < 0.004f) break; if (b >= 3) { L = add(L, had(thr, v(0.10f, 0.16f, 0.12f))); break; } }
  if ((owned && primary) || SEE) out.a = 1; out.c = L; return out; }
static V tone(V c) { c = mul(c, 1.0f); float l = lum(c); c = v(l + (c.x - l) * 1.10f, l + (c.y - l) * 1.10f, l + (c.z - l) * 1.10f); float *q = &c.x; for (int i = 0; i < 3; i++) { float x = Mf(0, q[i]); x = x < 0.60f ? x : 0.60f + 0.40f * (1 - expf(-(x - 0.60f) / 0.40f)); q[i] = x < 0.0031308f ? 12.92f * x : 1.055f * powf(x, 1 / 2.4f) - 0.055f; } return c; }
static unsigned char b8(float x) { return (unsigned char)cl(255 * x + 0.5f, 0, 255); }

// which part of the picture an object and its shadow can touch
static void project(V p, float W, float H, float *x, float *y) { V q = sub(p, EYE); float c = cosf(PITCH), s = sinf(PITCH), z = q.z * c + q.y * s, h = q.y * c - q.z * s; *x = W / 2 + H * FOCAL * q.x / z; *y = H / 2 - H * FOCAL * h / z; }
static void frame(int W, int H, int *x0, int *y0, int *x1, int *y1) { float a = 1e9f, b = 1e9f, c = -1e9f, d = -1e9f, k = PLACE[OBJ].k; for (int i = 0; i < 8; i++) { float x, y; project(add(OP, v(i & 1 ? 0.72f * k : -2.5f * k, i & 2 ? 1.32f * k : -0.1f, i & 4 ? 0.5f * k : -0.45f * k)), W, H, &x, &y); a = mf(a, x); c = Mf(c, x); b = mf(b, y); d = Mf(d, y); } *x0 = cl(a, 0, W); *x1 = cl(c + 1, 0, W); *y0 = cl(b, 0, H); *y1 = cl(d + 1, 0, H); }

int main(int ac, char **av) {
  int W = atoi(av[2]), H = atoi(av[3]), spp = atoi(av[4]); const char *what = ac > 5 ? av[5] : ""; OBJ = atoi(what); int lone = !strncmp(what, "cloud", 5); if (lone) ONLY = atoi(what + 5) - 1; if (!strcmp(what, "lawn")) SEE = 1; if (!strcmp(what, "sky")) NOCLOUD = 1; int x0 = 0, y0 = 0, x1 = W, y1 = H;   SUN = norm(v(0.80f, 0.56f, -0.40f)); lawn(); objSetup(); if (OBJ) frame(W, H, &x0, &y0, &x1, &y1);
  // the clouds, placed by hand: direction (x, y at one unit away), width, height, distance
  cloud(-0.54f, 0.075f, 0.62f, 0.195f, 160, 3, 0.62f); cloud(-0.16f, -0.075f, 0.56f, 0.140f, 260, 8, 0.8f); cloud(0.64f, 0.085f, 0.60f, 0.240f, 150, 5, 0.8f); cloud(0.36f, -0.080f, 0.62f, 0.120f, 280, 12, 0.8f); cloud(0.03f, 0.225f, 0.36f, 0.105f, 145, 21, 0.7f); cloud(0.34f, 0.265f, 0.20f, 0.060f, 150, 23, 0.6f); cloud(-0.62f, -0.075f, 0.56f, 0.120f, 290, 37, 0.8f);
  if (lone) { cloud(0.0f, 0.140f, 0.34f, 0.115f, 170, 44, 0.75f); cloud(0.10f, -0.050f, 0.40f, 0.125f, 230, 29, 0.8f); }   // two more that only pass by
  bakeClouds(); ENV = malloc(EW * EH * sizeof(V));
  if (!lone)
  #pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < EH; j++) for (int i = 0; i < EW; i++) { float y = (j + 0.5f) / EH, a = ((i + 0.5f) / EW - 0.5f) * 2 * PI, r = sqrtf(1 - y * y); ENV[j * EW + i] = sky(v(sinf(a) * r, y, cosf(a) * r), 1); }
  int w = x1 - x0, hh = y1 - y0, ch = OBJ || SEE || lone ? 4 : 3; unsigned char *o = calloc(w * hh, ch); int side = (int)ceilf(sqrtf(spp));
  #pragma omp parallel for schedule(dynamic, 2)
  for (int j = 0; j < hh; j++) { R = 88172645463325252ull ^ ((unsigned long long)(j + y0 + 1) * 0x9E3779B97F4A7C15ull); for (int k = 0; k < 8; k++) rnd(); for (int i = 0; i < w; i++) {
      V c = v(0, 0, 0); float a = 0, s0 = 0, s1 = 0; int n = 0; for (int q = 0; q < side; q++) for (int p = 0; p < side; p++) { float fx = (p + rnd()) / side, fy = (q + rnd()) / side; fx = fx * 1.3f - 0.15f; fy = fy * 1.3f - 0.15f; V dir = camera(i + x0 + fx, j + y0 + fy, W, H); Look l; if (lone || NOCLOUD) { l.c = sky(dir, 2); l.a = 1 - LEFT; if (NOCLOUD) l.a = 1; if (l.a > 0) l.c = mul(l.c, 1 / l.a); } else l = trace(EYE, dir); float m = lum(l.c); if (m > 6) l.c = mul(l.c, 6 / m); if (ch == 4) { c = add(c, mul(l.c, l.a)); a += l.a; } else c = add(c, l.c); n++; if (ch == 3 && q == 1 && p == side - 1 && side > 4) { /* open sky needs few samples */ float yy = camera(i + x0, j + y0, W, H).y; if (yy > 0.045f) goto done; } }
      done:; unsigned char *t = &o[(j * w + i) * ch]; if (ch == 3) { c = tone(mul(c, 1.0f / n)); t[0] = b8(c.x); t[1] = b8(c.y); t[2] = b8(c.z); }
      else if (a > 0) { V k = tone(mul(c, 1 / a)); t[0] = b8(k.x); t[1] = b8(k.y); t[2] = b8(k.z); t[3] = b8(a / n); } } }
  if (OBJ) { float fx, fy; project(v(OP.x, ground(OP.x, OP.z) + 0.10f, OP.z), W, H, &fx, &fy); printf("{\"x\":%d,\"y\":%d,\"w\":%d,\"h\":%d,\"fx\":%.1f,\"fy\":%.1f}\n", x0, y0, w, hh, fx, fy); }
  FILE *f = fopen(av[1], "wb"); fwrite(o, ch, w * hh, f); fclose(f); return 0; }
