// Ponte entre o site e a libvmaf (Netflix, BSD+Patent). Um contexto por trecho.
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include "libvmaf/libvmaf.h"
#include "libvmaf/model.h"
#include "read_json_model.h"
extern const char m1080[], m4k[]; extern const int m1080_len, m4k_len;
static VmafContext *ctx; static VmafModel *model; static int W, H, B, OW, OH, n; static unsigned char *in[2]; static double *last; static int *ix; static short *cx, *cy; static int *iy; static float *row;
#define E(x) __attribute__((export_name(#x))) x
// w, h: tamanho do vídeo. ow, oh: tamanho em que se compara. bytes: 1 ou 2 por ponto.
int E(open_)(int w, int h, int ow, int oh, int bytes) {
  VmafConfiguration c = { .log_level = VMAF_LOG_LEVEL_NONE, .n_threads = 0, .n_subsample = 1 }; VmafModelConfig mc = { .name = "vmaf" }; int e;
  if ((e = vmaf_init(&ctx, c))) return e; const int k = oh > 1440; if ((e = vmaf_read_json_model_from_buffer(&model, &mc, k ? m4k : m1080, k ? m4k_len : m1080_len))) return e;
  W = w; H = h; OW = ow; OH = oh; B = bytes; n = 0; for (int i = 0; i < 2; i++) { free(in[i]); in[i] = malloc((size_t)w * h * bytes); if (!in[i]) return -12; }
  return vmaf_use_features_from_model(ctx, model);
}
unsigned char *E(plane)(int i) { return in[i]; }
static float cub(float x) { x = fabsf(x); return x < 1 ? (1.5f * x - 2.5f) * x * x + 1 : x < 2 ? ((-.5f * x + 2.5f) * x - 4) * x + 2 : 0; }
static float at(const unsigned char *p, int x, int y) { x = x < 0 ? 0 : x >= W ? W - 1 : x; y = y < 0 ? 0 : y >= H ? H - 1 : y; return B == 1 ? p[y * W + x] : ((const unsigned short *)p)[y * W + x]; }
// aumenta a imagem menor que 1080p, como a TV faz (bicúbico, separado em linhas e colunas)
static void grow(const unsigned char *p, VmafPicture *o) {
  float *t = malloc(sizeof(float) * OW * H); const float sx = (float)W / OW, sy = (float)H / OH, top = B == 1 ? 255 : 1023;
  for (int x = 0; x < OW; x++) { const float u = (x + .5f) * sx - .5f; const int a = floorf(u); float k[4]; for (int i = 0; i < 4; i++) k[i] = cub(u - (a - 1 + i)); for (int y = 0; y < H; y++) { float s = 0; for (int i = 0; i < 4; i++) s += k[i] * at(p, a - 1 + i, y); t[y * OW + x] = s; } }
  for (int y = 0; y < OH; y++) { const float u = (y + .5f) * sy - .5f; const int a = floorf(u); const float *r[4]; float k[4]; for (int i = 0; i < 4; i++) { int q = a - 1 + i; q = q < 0 ? 0 : q >= H ? H - 1 : q; r[i] = t + q * OW; k[i] = cub(u - (a - 1 + i)); }
    unsigned char *d = (unsigned char *)o->data[0] + y * o->stride[0]; for (int x = 0; x < OW; x++) { float s = k[0] * r[0][x] + k[1] * r[1][x] + k[2] * r[2][x] + k[3] * r[3][x]; s = s < 0 ? 0 : s > top ? top : s; if (B == 1) d[x] = (unsigned char)(s + .5f); else ((unsigned short *)d)[x] = (unsigned short)(s + .5f); } }
  free(t);
}
// compara os dois quadros que estão em plane(0), o original, e plane(1), o convertido
int E(feed)(void) {
  VmafPicture p[2]; int e;
  for (int i = 0; i < 2; i++) { if ((e = vmaf_picture_alloc(&p[i], VMAF_PIX_FMT_YUV400P, B == 1 ? 8 : 10, OW, OH))) return e;
    if (OW != W || OH != H) grow(in[i], &p[i]); else for (int y = 0; y < H; y++) memcpy((unsigned char *)p[i].data[0] + y * p[i].stride[0], in[i] + (size_t)y * W * B, (size_t)W * B); }
  return vmaf_read_pictures(ctx, &p[0], &p[1], n++);
}
int E(finish)(void) { return vmaf_read_pictures(ctx, 0, 0, 0); }
double E(score)(int i) { double s; return vmaf_score_at_index(ctx, model, &s, i) ? -1 : s; }
void E(close_)(void) { vmaf_close(ctx); vmaf_model_destroy(model); ctx = 0; model = 0; }
