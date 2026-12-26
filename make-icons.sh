#!/bin/bash
# Прави иконите за PWA от ico.png. Пусни в главната папка на сайта (там, където е ico.png):
#   bash make-icons.sh            (или: bash make-icons.sh друго-име.png)
# Нужен е само ffmpeg. Резултатът е в папка icons/.
set -e
SRC="${1:-ico.png}"
BG="0x0d1117"          # цвят на фона за maskable/apple иконите (същият като background_color в manifest.json)

if [ ! -f "$SRC" ]; then echo "❌ Не намирам $SRC"; exit 1; fi
if ! command -v ffmpeg >/dev/null; then echo "❌ Нужен е ffmpeg"; exit 1; fi
mkdir -p icons

W=$(ffprobe -v error -select_streams v:0 -show_entries stream=width  -of csv=p=0 "$SRC")
H=$(ffprobe -v error -select_streams v:0 -show_entries stream=height -of csv=p=0 "$SRC")
echo "ℹ️  $SRC е ${W}x${H}px"
if [ "${W:-0}" -lt 512 ] || [ "${H:-0}" -lt 512 ]; then
  echo "⚠️  Картинката е по-малка от 512px - големите икони ще са леко размазани. По-добре е ico.png да е поне 512x512."
fi

# Квадратни икони с прозрачен фон (пропорциите се запазват)
for S in 192 512; do
  ffmpeg -y -loglevel error -i "$SRC" -vf "format=rgba,scale=${S}:${S}:force_original_aspect_ratio=decrease:flags=lanczos,pad=${S}:${S}:(ow-iw)/2:(oh-ih)/2:color=0x00000000" -frames:v 1 "icons/icon-${S}.png"
done

# Maskable: логото е в централните ~66%, за да не се реже от кръглите/заоблени маски на Android
ffmpeg -y -loglevel error -i "$SRC" -vf "format=rgba,scale=340:340:force_original_aspect_ratio=decrease:flags=lanczos,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=${BG}" -frames:v 1 icons/icon-maskable-512.png

# iPhone/iPad: 180x180, без прозрачност (iOS я пълни с черно)
ffmpeg -y -loglevel error -i "$SRC" -vf "format=rgba,scale=150:150:force_original_aspect_ratio=decrease:flags=lanczos,pad=180:180:(ow-iw)/2:(oh-ih)/2:color=${BG}" -frames:v 1 icons/apple-touch-icon.png

echo "✅ Готово:"; ls -la icons/
