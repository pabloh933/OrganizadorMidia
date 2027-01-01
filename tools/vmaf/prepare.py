# Ajustes para o navegador: modelos dentro do programa, sem arquivos e sem exceções de C++.
import re, sys
src, gen = sys.argv[1], sys.argv[2]
open(gen + '/config.h', 'w').write('#define VMAF_BUILT_IN_MODELS 0\n#define VMAF_FLOAT_FEATURES 0\n'); open(gen + '/vcs_version.h', 'w').write('#define VMAF_VERSION "wasm"\n')
o = '#include <stddef.h>\n'
for n, f in (('m1080', 'vmaf_v0.6.1'), ('m4k', 'vmaf_4k_v0.6.1')):
    b = open(f'{src}/model/{f}.json', 'rb').read(); o += f'const char {n}[]={{{",".join(map(str, b))},0}};const int {n}_len={len(b)};\n'
open(gen + '/models.c', 'w').write(o)
s = open(src + '/libvmaf/src/svm.cpp').read()
a = s.index('class SVMModelParserFileSource'); b = s.index('class SVMModelParserBufferSource'); s = s[:a] + s[b:]
s = re.sub(r'\t\ttry \{\n(.*?)\t\t\} catch \(std::runtime_error& e\) \{.*?return false;\n\t\t\}\n', r'\1', s, flags=re.S)
s = re.sub(r'throw std::runtime_error\([^;]*\)', 'abort()', s)
a = s.index('svm_model* svm_load_model(const char* model_file_name) {'); b = s.index('svm_model* svm_parse_model_from_buffer(const')
open(gen + '/svm.cpp', 'w').write((s[:a] + 'svm_model* svm_load_model(const char*) { return nullptr; }\n' + s[b:]).replace('#include <fstream>\n', ''))

# A conta mais demorada (VIF), com os laços trocados de ordem para o navegador somar vários pontos de uma vez. O resultado é o mesmo, número por número.
s = open(src + '/libvmaf/src/feature/integer_vif.c').read()
help_ = '''
#include <wasm_simd128.h>
#define ROW 8192
#define PAD 16
// linhas de 16 bits: brilho dos dois e, para os três produtos, a metade de cima e a de baixo. A soma dos pesos é 65536, então nada passa de 32 bits.
static uint16_t rw[8][ROW + 2 * PAD + 16]; static uint32_t su[8][ROW + 16]; static uint64_t qa[ROW], qb[ROW], qc[ROW];
static void split(const uint32_t *restrict p, uint16_t *restrict hi, uint16_t *restrict lo, int w) { for (int j = -PAD; j < w + PAD; j++) { hi[j + PAD] = p[j] >> 16; lo[j + PAD] = p[j]; } }
static void side(const uint16_t *p, uint32_t *o, const uint16_t *f, int n, int w) {
    v128_t c[17]; for (int k = 0; k < n; k++) c[k] = wasm_u16x8_splat(f[k]); p += PAD - n / 2;
    for (int j = 0; j < w; j += 8) { v128_t a = wasm_i32x4_splat(0), b = a; for (int k = 0; k < n; k++) { const v128_t v = wasm_v128_load(p + j + k); a = wasm_i32x4_add(a, wasm_u32x4_extmul_low_u16x8(v, c[k])); b = wasm_i32x4_add(b, wasm_u32x4_extmul_high_u16x8(v, c[k])); } wasm_v128_store(o + j, a); wasm_v128_store(o + j + 4, b); }
}
// as cinco somas das linhas e das colunas, com a borda espelhada já feita
static void across(const uint32_t *m, const uint32_t *n, const uint32_t *x, const uint32_t *y, const uint32_t *z, const uint16_t *f, int k, int w) {
    for (int j = -PAD; j < w + PAD; j++) { rw[0][j + PAD] = m[j]; rw[1][j + PAD] = n[j]; } split(x, rw[2], rw[3], w); split(y, rw[4], rw[5], w); split(z, rw[6], rw[7], w); for (int i = 0; i < 8; i++) side(rw[i], su[i], f, k, w);
}
static void down8(const uint8_t *a, const uint8_t *b, ptrdiff_t st, uint32_t *m, uint32_t *n, uint32_t *x, uint32_t *y, uint32_t *z, const uint16_t *f, int k, int w) {
    v128_t c[17]; for (int i = 0; i < k; i++) c[i] = wasm_u16x8_splat(f[i]); uint32_t *O[5] = { m, n, x, y, z }; int j = 0;
    for (; j + 8 <= w; j += 8) { v128_t s[10]; for (int i = 0; i < 10; i++) s[i] = wasm_i32x4_splat(0);
        for (int i = 0; i < k; i++) { const v128_t p = wasm_u16x8_load8x8(a + i * st + j), q = wasm_u16x8_load8x8(b + i * st + j), v[5] = { p, q, wasm_i16x8_mul(p, p), wasm_i16x8_mul(q, q), wasm_i16x8_mul(p, q) };
            for (int t = 0; t < 5; t++) { s[2 * t] = wasm_i32x4_add(s[2 * t], wasm_u32x4_extmul_low_u16x8(v[t], c[i])); s[2 * t + 1] = wasm_i32x4_add(s[2 * t + 1], wasm_u32x4_extmul_high_u16x8(v[t], c[i])); } }
        for (int t = 0; t < 5; t++) { wasm_v128_store(O[t] + j, s[2 * t]); wasm_v128_store(O[t] + j + 4, s[2 * t + 1]); } }
    for (; j < w; j++) { uint32_t s[5] = {0}; for (int i = 0; i < k; i++) { const uint32_t p = a[i * st + j], q = b[i * st + j]; s[0] += f[i] * p; s[1] += f[i] * q; s[2] += f[i] * p * p; s[3] += f[i] * q * q; s[4] += f[i] * p * q; } for (int t = 0; t < 5; t++) O[t][j] = s[t]; }
}
static void down16(const uint16_t *restrict a, const uint16_t *restrict b, uint32_t *restrict m, uint32_t *restrict n, uint64_t *restrict x, uint64_t *restrict y, uint64_t *restrict z, uint32_t c, int w) { for (int j = 0; j < w; j++) { const uint32_t p = a[j], q = b[j], u = c * p, v = c * q; m[j] += u; n[j] += v; x[j] += (uint64_t)u * p; y[j] += (uint64_t)v * q; z[j] += (uint64_t)u * q; } }
'''
at = s.index('void vif_statistic_8('); s = s[:at] + help_ + s[at:]
def block(s, fn, vert, filt):
    a = s.index('void ' + fn + '('); v = s.index('        //VERTICAL', a); p = s.index('        PADDING_SQ_DATA(', v); s = s[:v] + vert + s[p:]
    h = s.index('        //HORIZONTAL', a); e = s.index('            uint32_t mu1_val = accum_mu1;', h)
    return s[:h] + f'''        across(buf.tmp.mu1, buf.tmp.mu2, buf.tmp.ref, buf.tmp.dis, buf.tmp.ref_dis, {filt}, fwidth, w);
        for (unsigned j = 0; j < w; ++j) {{
            uint32_t accum_mu1 = su[0][j], accum_mu2 = su[1][j]; uint64_t accum_ref = ((uint64_t)su[2][j] << 16) + su[3][j], accum_dis = ((uint64_t)su[4][j] << 16) + su[5][j], accum_ref_dis = ((uint64_t)su[6][j] << 16) + su[7][j];
''' + s[e:]
s = block(s, 'vif_statistic_8', '''        down8((uint8_t *)buf.ref + ((int)i - (int)(fwidth / 2)) * buf.stride, (uint8_t *)buf.dis + ((int)i - (int)(fwidth / 2)) * buf.stride, buf.stride, buf.tmp.mu1, buf.tmp.mu2, buf.tmp.ref, buf.tmp.dis, buf.tmp.ref_dis, vif_filt_s0, fwidth, w);
        for (unsigned j = 0; j < w; ++j) { buf.tmp.mu1[j] = (buf.tmp.mu1[j] + 128) >> 8; buf.tmp.mu2[j] = (buf.tmp.mu2[j] + 128) >> 8; }

''', 'vif_filt_s0')
s = block(s, 'vif_statistic_16', '''        memset(buf.tmp.mu1, 0, 4 * w); memset(buf.tmp.mu2, 0, 4 * w); memset(qa, 0, 8 * w); memset(qb, 0, 8 * w); memset(qc, 0, 8 * w);
        for (unsigned fi = 0; fi < fwidth; ++fi) { const ptrdiff_t o = ((int)i - (int)(fwidth / 2) + (int)fi) * (buf.stride / (ptrdiff_t)sizeof(uint16_t)); down16((uint16_t *)buf.ref + o, (uint16_t *)buf.dis + o, buf.tmp.mu1, buf.tmp.mu2, qa, qb, qc, vif_filt[fi], w); }
        for (unsigned j = 0; j < w; ++j) { buf.tmp.mu1[j] = (uint16_t)((buf.tmp.mu1[j] + add_shift_round_VP) >> shift_VP); buf.tmp.mu2[j] = (uint16_t)((buf.tmp.mu2[j] + add_shift_round_VP) >> shift_VP);
            buf.tmp.ref[j] = (uint32_t)((qa[j] + add_shift_round_VP_sq) >> shift_VP_sq); buf.tmp.dis[j] = (uint32_t)((qb[j] + add_shift_round_VP_sq) >> shift_VP_sq); buf.tmp.ref_dis[j] = (uint32_t)((qc[j] + add_shift_round_VP_sq) >> shift_VP_sq); }

''', 'vif_filt')
open(src + '/libvmaf/src/feature/integer_vif.c', 'w').write(s)
