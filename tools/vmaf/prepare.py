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
