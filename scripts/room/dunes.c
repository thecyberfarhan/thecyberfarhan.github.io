// The FarhanOS wallpaper: dunes of the Cholistan desert with a many-towered mud-brick fort on the skyline.
// Fully computed, no photo. Usage: dunes out.raw width height mode(0 dusk, 1 night, 2 day)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
typedef struct { float x, y, z; } V;
static V v(float x, float y, float z) { return (V){x, y, z}; } static V ad(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); } static V mu(V a, float s) { return v(a.x * s, a.y * s, a.z * s); } static float dt(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } static V no(V a) { return mu(a, 1 / sqrtf(dt(a, a))); }
static V mx(V a, V b, float t) { return ad(mu(a, 1 - t), mu(b, t)); } static float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; } static float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static float hs(int x, int y) { unsigned h = (unsigned)x * 374761393u + (unsigned)y * 668265263u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffffff) / 16777215.0f; }
static float ns(float x, float y) { int i = (int)floorf(x), j = (int)floorf(y); float a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (hs(i, j) * (1 - a) + hs(i + 1, j) * a) * (1 - b) + (hs(i, j + 1) * (1 - a) + hs(i + 1, j + 1) * a) * b; }
// one dune train: a long gentle side, a sharp crest, a short steep side
static float dune(float p) { float t = p - floorf(p); return t < 0.72f ? ss(0, 1, t / 0.72f) * 0.55f + 0.45f * (t / 0.72f) * (t / 0.72f) : powf(1 - (t - 0.72f) / 0.28f, 1.35f); }
static float H(float x, float z) {
  float w = ns(x * 0.012f + 3, z * 0.012f) * 2.6f + ns(x * 0.035f, z * 0.035f + 9) * 0.5f; float big = dune(z * 0.0105f + x * 0.0042f + w * 0.55f) * (6 + 7 * ns(x * 0.008f + 20, z * 0.008f)); float mid = dune(z * 0.034f - x * 0.011f + w * 0.9f) * 1.9f * ns(x * 0.02f, z * 0.02f + 40);
  float far = ss(150, 330, z); float near = 0.35f + 0.65f * ss(20, 90, z); return (big * near + mid) * (1 - 0.72f * far) + 3.2f * far; }
static float fort(V p) { // walls and tapering round towers
  p.x -= 44; p.z -= 372; float c = cosf(0.32f), s = sinf(0.32f), X = p.x * c - p.z * s, Z = -(p.x * s + p.z * c), y = p.y - 2; float half = 66, k = 13.2f;
  float bx = fabsf(X) - half, bz = fabsf(Z + 30) - 30, by = y - 21; float box = fmaxf(fmaxf(bx, bz), by); float i = cl(roundf(X / k), -5, 5); float tx = X - i * k, r = 5.0f - 0.055f * y; float t = fmaxf(sqrtf(tx * tx + Z * Z) - r, y - 24.5f);
  float zi = cl(roundf((Z + 30) / 15), -2, 2); float tz = Z + 30 - zi * 15; float t2 = fmaxf(sqrtf(tz * tz + (fabsf(X) - half) * (fabsf(X) - half)) - r, y - 24.5f); float gate = fmaxf(fmaxf(fabsf(X - 6.6f) - 5, fabsf(Z - 3) - 5), y - 28); return fminf(fminf(box, fminf(t, t2)), gate); }
typedef struct { V sun, sunC, lo, mi, hi, amb, sand; float haze; } Mode;
static V sky(V d, Mode *m, int night) { float y = cl(d.y, 0, 1); V c = mx(m->lo, m->mi, ss(0, 0.22f, y)); c = mx(c, m->hi, ss(0.12f, 0.75f, y)); float s = cl(dt(d, m->sun), 0, 1);
  if (!night) { c = ad(c, mu(m->sunC, 0.20f * powf(s, 12) + 0.5f * powf(s, 260))); if (s > 0.99965f) c = mu(m->sunC, 1.5f); float cn = ns(d.x / (y + 0.06f) * 1.7f, d.z / (y + 0.06f) * 5.0f) * 0.6f + ns(d.x / (y + 0.06f) * 4, d.z / (y + 0.06f) * 13.0f) * 0.4f; c = mx(c, ad(mu(m->sunC, 0.30f), mu(m->lo, 0.62f)), ss(0.56f, 0.86f, cn) * 0.5f * ss(0.02f, 0.12f, y) * (1 - ss(0.4f, 0.8f, y))); }
  else { float az = atan2f(d.x, d.z) * 190, el = d.y * 190; int i = (int)floorf(az), j = (int)floorf(el); float h = hs(i, j); if (h > 0.975f) { float dx = az - i - 0.5f, dy = el - j - 0.5f; float q = hs(i + 9, j) * hs(i, j + 4); c = ad(c, mu(v(0.85f, 0.9f, 1), 1.6f * q * ss(0.42f, 0.0f, sqrtf(dx * dx + dy * dy)) * ss(0.02f, 0.2f, y))); } float band = expf(-powf((d.x * 0.75f - d.y + 0.25f) * 3.4f, 2)); c = ad(c, mu(v(0.10f, 0.10f, 0.16f), band * (0.4f + ns(d.x * 9, d.y * 9)))); if (s > 0.99930f) c = v(1.15f, 1.12f, 1.0f); else c = ad(c, mu(v(0.5f, 0.55f, 0.7f), 0.22f * powf(s, 90))); }
  return c; }
static float shade(V p, V L) { float t = 0.4f, r = 1; for (int i = 0; i < 48 && t < 170; i++) { V q = ad(p, mu(L, t)); float d = fminf(q.y - H(q.x, q.z), fort(q)); if (d < 0.01f) return 0; r = fminf(r, 14 * d / t); t += cl(d * 0.7f, 0.25f, 9); } return r; }
int main(int ac, char **av) {
  int W = atoi(av[2]), Hh = atoi(av[3]), md = atoi(av[4]); Mode M[3] = {
    { no(v(-0.88f, 0.17f, 0.30f)), v(1.0f, 0.56f, 0.28f), v(0.96f, 0.53f, 0.36f), v(0.72f, 0.42f, 0.50f), v(0.19f, 0.22f, 0.42f), v(0.25f, 0.20f, 0.33f), v(0.84f, 0.52f, 0.32f), 0.0030f },
    { no(v(0.60f, 0.40f, 0.62f)), v(0.42f, 0.52f, 0.80f), v(0.10f, 0.14f, 0.27f), v(0.05f, 0.075f, 0.18f), v(0.012f, 0.02f, 0.065f), v(0.05f, 0.07f, 0.15f), v(0.42f, 0.42f, 0.52f), 0.0036f },
    { no(v(-0.72f, 0.40f, 0.12f)), v(0.92f, 0.84f, 0.68f), v(0.80f, 0.86f, 0.88f), v(0.50f, 0.70f, 0.87f), v(0.15f, 0.38f, 0.70f), v(0.36f, 0.42f, 0.54f), v(0.66f, 0.46f, 0.27f), 0.0020f } }, *m = &M[md];
  unsigned char *o = malloc(W * Hh * 3); V e = v(0, 0, 0); e.y = 24.0f; float pit = -0.085f;
  #pragma omp parallel for schedule(dynamic, 4)
  for (int j = 0; j < Hh; j++) for (int i = 0; i < W; i++) { V acc = v(0, 0, 0); enum { A = 4 };
    for (int a = 0; a < A; a++) { float ox = (a % 2) * 0.5f + 0.25f, oy = (a / 2) * 0.5f + 0.25f, x = ((i + ox) / W - 0.5f) * 1.18f * W / Hh * 0.75f, y = (0.5f - (j + oy) / Hh) * 0.885f + 0.115f; V d = no(v(x, y + pit, 1)); float t = 0.5f; int hit = 0; V p;
      for (int k = 0; k < 260 && t < 640; k++) { p = ad(e, mu(d, t)); if (d.y > 0 && p.y > 46) break; float h = p.y - H(p.x, p.z), f = p.z > 250 ? fort(p) : 1e3f; if (h < 0.0012f * t || f < 0.03f) { hit = f < h ? 2 : 1; break; } t += fminf(cl(h * 0.42f, 0.02f, 8), f * 0.9f + 0.02f); }
      V c, S = sky(d, m, md == 1);
      if (!hit) c = S; else { V n, alb; float q = 0.02f + 0.0012f * t;
        if (hit == 1) { n = no(v(H(p.x - q, p.z) - H(p.x + q, p.z), 2 * q, H(p.x, p.z - q) - H(p.x, p.z + q))); float near = expf(-t * 0.020f), rp = sinf((p.z * 5.2f + p.x * 1.7f) + 5 * ns(p.x * 0.35f, p.z * 0.35f)); n = no(ad(n, mu(v(0.35f, 0, 1), rp * 0.115f * near))); alb = mu(m->sand, 0.88f + 0.16f * ns(p.x * 0.2f, p.z * 0.2f) + 0.05f * hs((int)(p.x * 90), (int)(p.z * 90)) * near); }
        else { V g = v(fort(ad(p, v(0.1f, 0, 0))) - fort(ad(p, v(-0.1f, 0, 0))), fort(ad(p, v(0, 0.1f, 0))) - fort(ad(p, v(0, -0.1f, 0))), fort(ad(p, v(0, 0, 0.1f))) - fort(ad(p, v(0, 0, -0.1f)))); n = no(g); alb = mu(v(0.62f, 0.38f, 0.25f), 0.8f + 0.25f * ns(p.x * 0.8f, p.y * 2.4f)); }
        float nl = cl(dt(n, m->sun), 0, 1), sh = nl > 0 ? shade(ad(p, mu(n, 0.05f + 0.001f * t)), m->sun) : 0; V L = ad(mu(m->sunC, 2.5f * nl * sh), mu(m->amb, 0.75f + 0.5f * n.y)); L = ad(L, mu(m->lo, 0.16f * cl(-n.z * 0.5f + 0.5f, 0, 1))); c = v(alb.x * L.x, alb.y * L.y, alb.z * L.z); V hd = no(v(d.x, 0.015f, d.z)); c = mx(c, sky(hd, m, 1 - (md != 1)), 1 - expf(-t * m->haze)); if (md == 1) c = mx(c, m->lo, 0.0f); }
      acc = ad(acc, c); }
    acc = mu(acc, 1.0f / A); float C[3] = { acc.x, acc.y, acc.z }; float g = (hs(i, j) - 0.5f) * 0.008f; for (int k = 0; k < 3; k++) { float x = fmaxf(0, C[k]); x = x < 0.7f ? x : 0.7f + 0.3f * (1 - expf(-(x - 0.7f) / 0.3f)); o[(j * W + i) * 3 + k] = (unsigned char)cl(255 * (powf(x, 1 / 1.35f) + g), 0, 255); } }
  FILE *f = fopen(av[1], "wb"); fwrite(o, 1, W * Hh * 3, f); fclose(f); return 0; }
