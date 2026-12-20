"""Make the judges' cut at pauses in the original 15 fps screen recording."""
from pathlib import Path
import hashlib
import json
import subprocess

source = Path('public/AfterPlow.mp4')
target = Path('public/AfterPlow-Judges-Under-3-Min.mp4')
assert hashlib.sha256(source.read_bytes()).hexdigest() == '050ec5498cb1719aa59a63abbc4d3856aeef12e0b46fe34f48c4c205db3bd25d', 'Recheck edit points when changing the long recording'
# Half-open frame ranges preserve the plow pass, Maya's trade-off, a manual edit,
# the optimizer, graph explanation, assumptions, credits and closing question.
ranges = [(0, 186), (312, 734), (832, 1152), (1254, 1373),
          (1481, 1841), (1984, 2529), (2895, 3525)]
frames = sum(b-a for a,b in ranges)
selection = '+'.join(f'between(n,{a},{b-1})' for a,b in ranges)
font = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
label = f"drawtext=fontfile={font}:fontsize=18:x=55:enable='lt(n,186)'"
filters = (
    f"select='{selection}',setpts=N/(15*TB),"
    "drawbox=x=40:y=816:w=208:h=77:color=0x0e2236:t=fill:enable='lt(n,186)',"
    f"{label}:text='FOR JUDGES':y=831:fontcolor=0xffc27e,"
    f"{label}:text='UNDER 3 MIN':y=857:fontcolor=white"
)
# 3,200 samples at 48 kHz correspond to a single video frame.
audio = f"aresample=48000,asetnsamples=n=3200:p=1,aselect='{selection}',asetpts=N/SR/TB"
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(source),'-vf',filters,
                '-af',audio,'-c:v','libx264','-crf','16','-preset','veryfast',
                '-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',
                '-metadata','title=AfterPlow | For judges | Under 3 min',str(target)], check=True)

def ms(stamp):
    h, m, s = stamp.split(':')
    return (int(h) * 3600 + int(m) * 60) * 1000 + round(float(s) * 1000)

def stamp(value):
    return f"00:{value//60000:02}:{value//1000%60:02}.{value%1000:03}"

def frame_ms(n):
    return round(n*1000/15)

cues = source.with_suffix('.vtt').read_text(encoding='utf-8').strip().split('\n\n')[1:]
out = ['WEBVTT']
offset = 0
for a,b in ranges:
    for cue in cues:
        times, words = cue.split('\n', 1)
        start, end = [ms(v) for v in times.split(' --> ')]
        if not frame_ms(a) <= start < frame_ms(b):
            continue
        assert end <= frame_ms(b)
        shift = frame_ms(offset)-frame_ms(a)
        until = min(end+shift,frame_ms(offset+b-a))
        out.append(f'{stamp(start+shift)} --> {stamp(until)}\n{words}')
    offset += b-a
target.with_suffix('.vtt').write_text('\n\n'.join(out)+'\n', encoding='utf-8')
info = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
    'stream=codec_name,width,height,duration,nb_frames:format=duration','-of','json',str(target)]))
print(info, len(out)-1, 'caption cues')
v, a = info['streams']
assert v['codec_name']=='h264' and a['codec_name']=='aac'
assert (v['width'],v['height'],int(v['nb_frames'])) == (1600,900,frames)
assert abs(float(v['duration'])-float(a['duration'])) < 0.1
assert 170 < float(info['format']['duration']) < 180
assert 'After the plow passes' in out[-1]
