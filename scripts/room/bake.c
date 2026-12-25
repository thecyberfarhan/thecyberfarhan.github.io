// Lightmap path tracer for /room/. Reads the scene written by bake.mjs and works out, for every lightmap
// texel, how much light arrives from each light separately (sun, sky, lamp, shelf strips, monitor), bounces
// included. The page can then switch any light on or off without lighting anything itself.
// Build: cc -O3 -march=native -fopenmp bake.c -o bake -lm      Run: bake scene.bin out.bin samples
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>
typedef struct { float x, y, z; } V;
static inline V v3(float x, float y, float z) { return (V){x, y, z}; }
static inline V add(V a, V b) { return v3(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float s) { return v3(a.x * s, a.y * s, a.z * s); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline V norm(V a) { float l = sqrtf(dot(a, a)); return l > 0 ? mul(a, 1 / l) : a; }

typedef struct { V a, e1, e2; int id; } Tri;
typedef struct { float lo[3], hi[3]; int left, n; } Node;     // n > 0: leaf, left = first triangle
static Tri *T; static V *Alb, *Ng; static Node *N; static int nN = 1, nT;

static int build(int node, int s, int e, V *cen, int *ord, V *blo, V *bhi) {
  Node *q = &N[node]; float lo[3] = {1e9, 1e9, 1e9}, hi[3] = {-1e9, -1e9, -1e9}, cl[3] = {1e9, 1e9, 1e9}, ch[3] = {-1e9, -1e9, -1e9};
  for (int i = s; i < e; i++) { float *l = &blo[ord[i]].x, *h = &bhi[ord[i]].x, *c = &cen[ord[i]].x; for (int k = 0; k < 3; k++) { if (l[k] < lo[k]) lo[k] = l[k]; if (h[k] > hi[k]) hi[k] = h[k]; if (c[k] < cl[k]) cl[k] = c[k]; if (c[k] > ch[k]) ch[k] = c[k]; } }
  memcpy(q->lo, lo, 12); memcpy(q->hi, hi, 12);
  int cnt = e - s; if (cnt <= 4) { q->left = s; q->n = cnt; return 0; }
  float best = 1e30; int bax = -1, bbin = 0; enum { B = 16 };
  for (int ax = 0; ax < 3; ax++) {
    float ext = ch[ax] - cl[ax]; if (ext < 1e-7) continue;
    float bl[B][3], bh[B][3]; int bc[B] = {0};
    for (int b = 0; b < B; b++) for (int k = 0; k < 3; k++) { bl[b][k] = 1e9; bh[b][k] = -1e9; }
    for (int i = s; i < e; i++) { int b = (int)((&cen[ord[i]].x)[ax] * 0 + ((&cen[ord[i]].x)[ax] - cl[ax]) / ext * B); if (b >= B) b = B - 1; bc[b]++; for (int k = 0; k < 3; k++) { float l = (&blo[ord[i]].x)[k], h = (&bhi[ord[i]].x)[k]; if (l < bl[b][k]) bl[b][k] = l; if (h > bh[b][k]) bh[b][k] = h; } }
    float ra[B]; int rc[B]; float L[3] = {1e9, 1e9, 1e9}, H[3] = {-1e9, -1e9, -1e9}; int c = 0;
    for (int b = B - 1; b > 0; b--) { c += bc[b]; for (int k = 0; k < 3; k++) { L[k] = fminf(L[k], bl[b][k]); H[k] = fmaxf(H[k], bh[b][k]); } float dx = H[0] - L[0], dy = H[1] - L[1], dz = H[2] - L[2]; ra[b] = c ? dx * dy + dy * dz + dz * dx : 0; rc[b] = c; }
    for (int k = 0; k < 3; k++) { L[k] = 1e9; H[k] = -1e9; } c = 0;
    for (int b = 0; b < B - 1; b++) { c += bc[b]; for (int k = 0; k < 3; k++) { L[k] = fminf(L[k], bl[b][k]); H[k] = fmaxf(H[k], bh[b][k]); } if (!c || !rc[b + 1]) continue; float dx = H[0] - L[0], dy = H[1] - L[1], dz = H[2] - L[2]; float cost = (dx * dy + dy * dz + dz * dx) * c + ra[b + 1] * rc[b + 1]; if (cost < best) { best = cost; bax = ax; bbin = b; } }
  }
  int m = s;
  if (bax >= 0) { float ext = ch[bax] - cl[bax]; for (int i = s; i < e; i++) { int b = (int)(((&cen[ord[i]].x)[bax] - cl[bax]) / ext * B); if (b >= B) b = B - 1; if (b <= bbin) { int t = ord[i]; ord[i] = ord[m]; ord[m++] = t; } } }
  if (m == s || m == e) m = (s + e) / 2;
  int l = nN; nN += 2; q->left = l; q->n = 0;
  build(l, s, m, cen, ord, blo, bhi); build(l + 1, m, e, cen, ord, blo, bhi); return 0;
}
typedef struct { float t; int tri; } Hit;
// any = 1: stop at the first thing in the way
static inline int trace(V o, V d, float tmax, int any, Hit *h) {
  float ix = 1 / d.x, iy = 1 / d.y, iz = 1 / d.z; int st[64], sp = 0, cur = 0, found = 0; float best = tmax;
  for (;;) {
    Node *q = &N[cur];
    if (q->n) {
      for (int i = q->left; i < q->left + q->n; i++) {
        Tri *t = &T[i]; V p = cross(d, t->e2); float det = dot(t->e1, p); if (fabsf(det) < 1e-12f) continue;
        float inv = 1 / det; V s = sub(o, t->a); float u = dot(s, p) * inv; if (u < 0 || u > 1) continue;
        V r = cross(s, t->e1); float v = dot(d, r) * inv; if (v < 0 || u + v > 1) continue;
        float tt = dot(t->e2, r) * inv; if (tt > 1e-5f && tt < best) { if (any) return 1; best = tt; h->t = tt; h->tri = t->id; found = 1; }
      }
      if (!sp) return found; cur = st[--sp]; continue;
    }
    float tn[2]; int ok[2];
    for (int k = 0; k < 2; k++) {
      Node *c = &N[q->left + k]; float a = (c->lo[0] - o.x) * ix, b = (c->hi[0] - o.x) * ix, lo = fminf(a, b), hi = fmaxf(a, b);
      a = (c->lo[1] - o.y) * iy; b = (c->hi[1] - o.y) * iy; lo = fmaxf(lo, fminf(a, b)); hi = fminf(hi, fmaxf(a, b));
      a = (c->lo[2] - o.z) * iz; b = (c->hi[2] - o.z) * iz; lo = fmaxf(lo, fminf(a, b)); hi = fminf(hi, fmaxf(a, b));
      ok[k] = hi >= fmaxf(lo, 0) && lo < best; tn[k] = lo;
    }
    if (ok[0] && ok[1]) { int f = tn[1] < tn[0]; st[sp++] = q->left + !f; cur = q->left + f; }
    else if (ok[0]) cur = q->left; else if (ok[1]) cur = q->left + 1; else { if (!sp) return found; cur = st[--sp]; }
  }
}
static inline uint32_t rn(uint32_t *s) { uint32_t x = *s; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; }
static inline float rf(uint32_t *s) { return (rn(s) >> 8) * (1.0f / 16777216.0f); }
static V cosdir(V n, float a, float b) { float r = sqrtf(a), p = 6.2831853f * b; V t = fabsf(n.x) > 0.5f ? v3(0, 1, 0) : v3(1, 0, 0); V u = norm(cross(t, n)), w = cross(n, u); return norm(add(add(mul(u, r * cosf(p)), mul(w, r * sinf(p))), mul(n, sqrtf(fmaxf(0, 1 - a))))); }

typedef struct { V c, u, v, n; } Rect;
static V sun, bulb; static float bulbR, wx, wy0, wy1, wz0, wz1; static int nR; static Rect Rs[64];   // shelf strips first, then the doorway, then the monitor
enum { L = 8, M = 5 };   // sun, sky, strips, monitor, doorway (grey), then lamp r g b
static inline float rectL(V p, V n, Rect *r, float a, float b) {
  // no width: a tiny round bulb, as strong as its n.x says
  if (dot(r->u, r->u) == 0) { V q = add(r->c, v3((a - 0.5f) * 0.016f, (b - 0.5f) * 0.016f, 0)), d = sub(q, p); float d2 = dot(d, d), l = sqrtf(d2); d = mul(d, 1 / l); float c = dot(n, d); Hit h; if (c <= 0 || trace(p, d, l - 0.012f, 1, &h)) return 0; return r->n.x * c / fmaxf(d2, 0.0045f); }
  V q = add(r->c, add(mul(r->u, a), mul(r->v, b))), d = sub(q, p); float d2 = dot(d, d), l = sqrtf(d2); d = mul(d, 1 / l);
  float c = dot(n, d), e = -dot(r->n, d); if (c <= 0 || e <= 0) return 0; Hit h; if (trace(p, d, l - 0.004f, 1, &h)) return 0;
  V cr = cross(r->u, r->v); return sqrtf(dot(cr, cr)) * c * e / (3.14159f * fmaxf(d2, 1e-4f));
}
// light arriving straight from each source at a point: o[0] sun, o[1] sky, o[2] strips, o[3] monitor, o[4] doorway, o[5] lamp
static void direct(V p, V n, uint32_t *s, float *o, float a, float b) {
  Hit h; p = add(p, mul(n, 3e-4f)); for (int i = 0; i < 6; i++) o[i] = 0;
  float a2 = rf(s), b2 = rf(s);
  { V d = norm(add(mul(sun, -1), v3((a2 - 0.5f) * 0.03f, (b2 - 0.5f) * 0.03f, (rf(s) - 0.5f) * 0.03f))); float c = dot(n, d); if (c > 0 && !trace(p, d, 60, 1, &h)) o[0] = c; }
  { V q = v3(wx - 0.16f, wy0 + (wy1 - wy0) * a, wz0 + (wz1 - wz0) * b), d = sub(q, p); float d2 = dot(d, d), l = sqrtf(d2); d = mul(d, 1 / l); float c = dot(n, d), e = -d.x; if (c > 0 && e > 0 && !trace(p, d, l, 1, &h)) { float sky = d.y > 0 ? 1.0f - 0.45f * d.y : 0.32f; o[1] = sky * (wy1 - wy0) * (wz1 - wz0) * c * e / (3.14159f * fmaxf(d2, 1e-3f)); } }
  if (nR > 2) { int m = nR - 2, k = (int)(rf(s) * m); if (k >= m) k = m - 1; o[2] = rectL(p, n, &Rs[k], a, b2) * m; o[4] = rectL(p, n, &Rs[nR - 2], b, a2); }
  o[3] = rectL(p, n, &Rs[nR - 1], a2, b);
  { float z = 1 - 2 * a, r = sqrtf(fmaxf(0, 1 - z * z)), ph = 6.2831853f * b; V q = add(bulb, mul(v3(r * cosf(ph), z, r * sinf(ph)), bulbR)), d = sub(q, p); float d2 = dot(d, d), l = sqrtf(d2); d = mul(d, 1 / l); float c = dot(n, d); if (c > 0 && !trace(p, d, l - bulbR * 0.4f, 1, &h)) o[5] = c / fmaxf(d2, 0.0025f); }
}
#define RD(p, n) if (fread(p, 4, n, f) != (size_t)(n)) { puts("short read"); return 1; }
int main(int ac, char **av) {
  FILE *f = fopen(av[1], "rb"); int spp = atoi(av[3]); int hd[6]; RD(hd, 6); nT = hd[0]; int nX = hd[1], W = hd[2], H = hd[3], nC = hd[4]; nR = hd[5];
  float g[12]; RD(g, 12); sun = v3(g[0], g[1], g[2]); wx = g[3]; wy0 = g[4]; wy1 = g[5]; wz0 = g[6]; wz1 = g[7]; bulb = v3(g[8], g[9], g[10]); bulbR = g[11]; RD(Rs, nR * 12);
  float *P = malloc(nT * 36); Alb = malloc(nT * 12); int *fl = malloc(nT * 4); RD(P, nT * 9); RD(Alb, nT * 3); RD(fl, nT);
  int *xi = malloc(nX * 4); V *xp = malloc(nX * 12), *xn = malloc(nX * 12); int *C = malloc(nC * 16); RD(xi, nX); RD(xp, nX * 3); RD(xn, nX * 3); RD(C, nC * 4); fclose(f);
  // glowing things do not block light, so the bulb does not shade itself
  int m = 0; int *ord = malloc(nT * 4); V *cen = malloc(nT * 12), *bl = malloc(nT * 12), *bh = malloc(nT * 12); Ng = malloc(nT * 12);
  for (int i = 0; i < nT; i++) { V *q = (V *)(P + i * 9); for (int k = 0; k < 3; k++) { (&bl[i].x)[k] = fminf((&q[0].x)[k], fminf((&q[1].x)[k], (&q[2].x)[k])) - 1e-6f; (&bh[i].x)[k] = fmaxf((&q[0].x)[k], fmaxf((&q[1].x)[k], (&q[2].x)[k])) + 1e-6f; } cen[i] = mul(add(bl[i], bh[i]), 0.5f); Ng[i] = norm(cross(sub(q[1], q[0]), sub(q[2], q[0]))); if (!fl[i]) ord[m++] = i; }
  N = malloc(sizeof(Node) * (2 * m + 2)); build(0, 0, m, cen, ord, bl, bh); T = malloc(sizeof(Tri) * m);
  for (int i = 0; i < m; i++) { V *q = (V *)(P + ord[i] * 9); T[i] = (Tri){q[0], sub(q[1], q[0]), sub(q[2], q[0]), ord[i]}; }
  size_t px = (size_t)W * H; float *D = calloc(px * L, 4), *I = calloc(px * L, 4), *Dv = calloc(px * L, 4), *Iv = calloc(px * L, 4); unsigned char *on = calloc(px, 1);
  double t0 = omp_get_wtime();
  #pragma omp parallel for schedule(dynamic, 512)
  for (int x = 0; x < nX; x++) {
    uint32_t s = (uint32_t)(x * 2654435761u) ^ 0x9e3779b9u; if (!s) s = 1; for (int k = 0; k < 4; k++) rn(&s);
    float r1 = rf(&s), r2 = rf(&s), r3 = rf(&s), r4 = rf(&s), d[6], sd[L] = {0}, sd2[L] = {0}, si[L] = {0}, si2[L] = {0};
    for (int k = 0; k < spp; k++) {
      float a = fmodf(r1 + k * 0.7548777f, 1), b = fmodf(r2 + k * 0.5698403f, 1), a1 = fmodf(r3 + k * 0.8191725f, 1), b1 = fmodf(r4 + k * 0.6710436f, 1);
      direct(xp[x], xn[x], &s, d, a, b);
      for (int l = 0; l < M; l++) { sd[l] += d[l]; sd2[l] += d[l] * d[l]; } for (int l = M; l < L; l++) { sd[l] += d[5]; sd2[l] += d[5] * d[5]; }
      V p = xp[x], n = xn[x], th = v3(1, 1, 1); float acc[L] = {0};
      for (int bz = 0; bz < 5; bz++) {
        V dir = bz ? cosdir(n, rf(&s), rf(&s)) : cosdir(n, a1, b1); Hit h; if (!trace(add(p, mul(n, 3e-4f)), dir, 50, 0, &h)) break;
        p = add(add(p, mul(n, 3e-4f)), mul(dir, h.t)); n = Ng[h.tri]; if (dot(n, dir) > 0) n = mul(n, -1);
        th = v3(th.x * Alb[h.tri].x, th.y * Alb[h.tri].y, th.z * Alb[h.tri].z); float lum = 0.3f * th.x + 0.6f * th.y + 0.1f * th.z; if (lum < 0.004f) break;
        direct(p, n, &s, d, rf(&s), rf(&s)); for (int l = 0; l < M; l++) acc[l] += lum * d[l]; float lp = fminf(d[5], 40); acc[M] += th.x * lp; acc[M + 1] += th.y * lp; acc[M + 2] += th.z * lp;
      }
      for (int l = 0; l < L; l++) { si[l] += acc[l]; si2[l] += acc[l] * acc[l]; }
    }
    int q = xi[x]; on[q] = 1;
    for (int l = 0; l < L; l++) { float mD = sd[l] / spp, mI = si[l] / spp; D[q * L + l] = mD; I[q * L + l] = mI; Dv[q * L + l] = fmaxf(0, sd2[l] / spp - mD * mD) / spp; Iv[q * L + l] = fmaxf(0, si2[l] / spp - mI * mI) / spp; }
  }
  fprintf(stderr, "traced %d texels x %d in %.0f s\n", nX, spp, omp_get_wtime() - t0);
  // clean up the noise inside each chart. A neighbour counts only when it differs by less than the noise explains, so shadow edges stay
  for (int pass = 0; pass < 2; pass++) {
    float *A = pass ? I : D, *Vv = pass ? Iv : Dv, k2 = pass ? 6.0f : 3.0f; float *A2 = malloc(px * L * 4), *V2 = malloc(px * L * 4);
    for (int it = 0; it < (pass ? 5 : 3); it++) {
      int st = 1 << it; memcpy(A2, A, px * L * 4); memcpy(V2, Vv, px * L * 4);
      #pragma omp parallel for schedule(dynamic, 4)
      for (int c = 0; c < nC; c++) { int x0 = C[c * 4], y0 = C[c * 4 + 1], cw = C[c * 4 + 2], ch = C[c * 4 + 3];
        for (int y = y0; y < y0 + ch; y++) for (int x = x0; x < x0 + cw; x++) { size_t q = (size_t)y * W + x; if (!on[q]) continue;
          float sw[L], sa[L], sv[L]; for (int l = 0; l < L; l++) { sw[l] = 1; sa[l] = A2[q * L + l]; sv[l] = V2[q * L + l]; }
          for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { if (!i && !j) continue; int xx = x + i * st, yy = y + j * st; if (xx < x0 || yy < y0 || xx >= x0 + cw || yy >= y0 + ch) continue; size_t r = (size_t)yy * W + xx; if (!on[r]) continue;
            float kw = expf(-(i * i + j * j) * 0.35f);
            for (int l = 0; l < L; l++) { float df = A2[q * L + l] - A2[r * L + l], vv = V2[q * L + l] + V2[r * L + l], w = kw * expf(-df * df / (k2 * vv + 1e-9f + 1e-4f * A2[q * L + l] * A2[q * L + l])); sw[l] += w; sa[l] += w * A2[r * L + l]; sv[l] += w * w * V2[r * L + l]; } }
          for (int l = 0; l < L; l++) { A[q * L + l] = sa[l] / sw[l]; Vv[q * L + l] = sv[l] / (sw[l] * sw[l]); } } }
    }
    free(A2); free(V2);
  }
  for (size_t q = 0; q < px * L; q++) D[q] += I[q];
  // texels with no surface (corners of round charts) borrow from a neighbour
  for (int it = 0; it < 6; it++) { unsigned char *o2 = malloc(px); memcpy(o2, on, px); for (int c = 0; c < nC; c++) { int x0 = C[c * 4], y0 = C[c * 4 + 1], cw = C[c * 4 + 2], ch = C[c * 4 + 3]; for (int y = y0; y < y0 + ch; y++) for (int x = x0; x < x0 + cw; x++) { size_t q = (size_t)y * W + x; if (o2[q]) continue; int cn = 0; float s[L] = {0}; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { int xx = x + i, yy = y + j; if (xx < x0 || yy < y0 || xx >= x0 + cw || yy >= y0 + ch) continue; size_t r = (size_t)yy * W + xx; if (!o2[r]) continue; cn++; for (int l = 0; l < L; l++) s[l] += D[r * L + l]; } if (cn) { for (int l = 0; l < L; l++) D[q * L + l] = s[l] / cn; on[q] = 1; } } } free(o2); }
  f = fopen(av[2], "wb"); fwrite(D, 4, px * L, f); fclose(f); return 0;
}
