#!/bin/bash
# Compila lib/vmaf.wasm a partir do código oficial. Precisa de: pip install ziglang, git e python3.
# Uso: bash tools/vmaf/build.sh   (rodar na raiz do repositório)
set -e; HERE=$(cd "$(dirname "$0")" && pwd); OUT=$(cd "$HERE/../.." && pwd)/lib/vmaf.wasm; W=$(mktemp -d); cd "$W"
git clone -q https://github.com/Netflix/vmaf && git -C vmaf checkout -q 159f2da61118d3b9f20f0ae39cf6bfa7a6057a82
mkdir gen; cp "$HERE/api.c" .; python3 "$HERE/prepare.py" vmaf gen; set +e
S=vmaf/libvmaf/src; F=$S/feature; I="-Igen -I$S -I$F -I$F/common -I$S/../include"
FL="-target wasm32-wasi -mcpu=generic+simd128+bulk_memory -O3 -ffast-math -fno-math-errno -DNDEBUG -DOC_NEW_STYLE_INCLUDES -D_GNU_SOURCE -fno-exceptions -fno-rtti -w"
FL="${FL/-ffast-math /}"
C="$(ls $F/{picture_copy,integer_psnr,feature_extractor,feature_name,alias,integer_adm,feature_collector,integer_motion,integer_vif,ciede,mkdirp,float_ssim,float_ms_ssim,ssim,ms_ssim,cambi,luminance_tools,null,vif_tools,speed}.c $F/third_party/xiph/psnr_hvs.c $F/common/{alignment,convolution}.c $F/iqa/{decimate,ssim_tools,math_utils,convolve}.c $S/{libvmaf,predict,model,picture,mem,output,fex_ctx_vector,thread_pool,dict,opt,ref,read_json_model,pdjson,log,framesync,metadata_handler,picture_pool,conversion_policy,cpu}.c)"
mkdir -p o; rm -f o/*; for f in $C gen/models.c api.c; do python3 -m ziglang cc $FL -std=gnu11 $I -c $f -o o/$(basename $f .c).o || echo FALHOU $f; done
python3 -m ziglang c++ $FL $I -c gen/svm.cpp -o o/svm.o
python3 -m ziglang c++ -target wasm32-wasi -mexec-model=reactor -O3 -s o/*.o -o vmaf.wasm -Wl,--gc-sections -Wl,--max-memory=1073741824 -Wl,-z,stack-size=1048576

cp vmaf.wasm "$OUT" && ls -l "$OUT"
