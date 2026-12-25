"""Read and decode the *delivered* WebMs; verify canon timing, image change and
nonzero stereo audio. Requires ffmpeg/ffprobe and NumPy; no browser or network.
Optionally pass a directory extracted from the final portable ZIP.
"""
import json,subprocess,sys
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[1];media=Path(sys.argv[1]) if len(sys.argv)>1 else root/'public/films'
timeline=json.loads(subprocess.check_output(['node','--experimental-strip-types','--input-type=module','-e',"import {films,epilogues,filmDuration,filmForPreferences} from './src/films.ts';const a=[...films,...Object.values(epilogues)];console.log(JSON.stringify({...Object.fromEntries(a.map(f=>[f.id,filmDuration(f)])), 'chapter-2-gentle':filmDuration(filmForPreferences(a.find(f=>f.id==='chapter-2'),false,false))}));"],cwd=root,text=True))
entries={}
for fid,dur in timeline.items():
 f=media/(fid+'.webm')
 meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,codec_name,width,height,channels,r_frame_rate:format=duration','-of','json',str(f)]))
 v=next(x for x in meta['streams'] if x['codec_type']=='video');a=next(x for x in meta['streams'] if x['codec_type']=='audio')
 assert (v['codec_name'],v['width'],v['height'],v['r_frame_rate'])==('vp8',864,486,'24/1')
 assert (a['codec_name'],a['channels'])==('opus',2)
 actual=float(meta['format']['duration']);assert abs(actual-dur)<.13,(fid,actual,dur)
 # Decode, sample once per two seconds and compare within each film.
 raw=subprocess.check_output(['ffmpeg','-v','error','-threads','1','-i',str(f),'-vf','fps=1/2,scale=96:54:flags=area,format=gray','-f','rawvideo','pipe:1'])
 imgs=np.frombuffer(raw,dtype='uint8').reshape(-1,54,96).astype(float)
 change=float(np.max(np.mean(abs(np.diff(imgs,axis=0)),axis=(1,2))));assert change>1.5,(fid,'insufficient image change',change)
 ar=subprocess.check_output(['ffmpeg','-v','error','-threads','1','-i',str(f),'-vn','-f','f32le','-ac','2','-ar','8000','pipe:1'])
 audio=np.frombuffer(ar,dtype='<f4');rms=float(np.mean(audio**2)**.5);assert .004<rms<.35,(fid,'audio',rms)
 entries[fid]={'seconds':actual,'sampledFrameDifference':round(change,2),'audioRms':round(rms,4),'bytes':f.stat().st_size}
print(json.dumps(entries,ensure_ascii=False,indent=2))
