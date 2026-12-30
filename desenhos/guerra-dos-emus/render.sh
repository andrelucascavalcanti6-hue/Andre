# render.sh pasta dpr escala saida : renderiza em blocos (retoma se parar) e junta com o som
cd ~/desenho-animado; D=out/$1; mkdir -p $D; N=$(python3 -c "import json;print(json.load(open('out/cortes.json'))['total'])"); B=200
for ((a=0;a<N;a+=B)); do e=$((a+B-1)); ((e>=N)) && e=$((N-1)); f=$D/$(printf %05d $a).mp4; [ -f $f ] && continue
 for k in 1 2 3; do npx remotion render out/pacote3 Emus $D/tmp.mp4 --frames=$a-$e --scale $3 --concurrency 4 --timeout=120000 --crf 16 --muted --gl=angle --props="{\"dpr\":$2}" --browser-executable=/opt/pw-browsers/chromium --log=error 2>&1 | head -4 && [ -f $D/tmp.mp4 ] && mv $D/tmp.mp4 $f && break; done; echo "$(date +%T) $a-$e"; done
for f in $D/0*.mp4; do echo "file '$PWD/$f'"; done > $D/lista.txt
ffmpeg -y -v error -f concat -safe 0 -i $D/lista.txt -i /tmp/claude-0/s/906011637922/scratchpad/voz/mix.wav -map 0:v:0 -map 1:a:0 -vf scale=1080:1920:flags=lanczos,format=yuv420p -c:v libx264 -crf ${5:-18} -preset medium -c:a aac -b:a 192k -shortest -movflags +faststart $4 && ls -la $4
