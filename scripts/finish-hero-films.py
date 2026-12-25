"""Compose true Blender hero shots over the shadow-theatre edit, preserving Foley.
Step 1: python scripts/render-memory-films.py
Step 2: for S in will letter threshold mirror visitation; do MH_HERO_FPS=8 MH_HERO_SPP=4 MH_HERO_WIDTH=576 blender -b -t 2 --python-exit-code 1 -P scripts/render-hero-memory.py -- "$S" /tmp/mh75frames; done
Step 3: python scripts/grade-memory-mirror.py /tmp/mh75frames
Step 4: python scripts/finish-hero-films.py /tmp/mh75frames
The edit retains film time codes from films.ts, with 24 fps VP8 and stereo Opus.
"""
import json, os, subprocess, sys, tempfile, time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'public/films';FPS=24
def run(args):subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,args)],check=True)
def probe(path):
 return json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=index,codec_name,width,height','-of','json',str(path)]))
def main():
 fr=Path(sys.argv[1]); sfps=int(sys.argv[2]) if len(sys.argv)>2 else 8
 with tempfile.TemporaryDirectory() as td:
  d=Path(td)
  for fid,cuts in {'prologue':[('will',6),('letter',7),('threshold',5)],'chapter-2':[(None,6),(None,6),('mirror',6),(None,5),('visitation',2.35)]}.items():
   if len(sys.argv)>3 and fid not in sys.argv[3:]:continue
   target_movie=OUT/(fid+'.webm')
   src=Path(os.environ.get('MH_SHADOW_BASE',OUT))/(fid+'.webm');length=0;segments=[]
   for i,(k,sec) in enumerate(cuts):
    temp=d/(fid+str(i)+'.mkv')
    start=length;length+=sec;n=round(length*FPS)-round(start*FPS)
    if k:
     pattern=k+'-[0-9][0-9][0-9][0-9].jpg';inp=sorted(fr.glob(pattern))
     deadline=time.monotonic()+900
     while os.getenv('MH_WAIT_FOR_FRAMES') and len(inp)<round(sec*sfps) and time.monotonic()<deadline:
      time.sleep(2);inp=sorted(fr.glob(pattern))
     if os.getenv('MH_WAIT_FOR_FRAMES'):time.sleep(.4)
     assert len(inp)==round(sec*sfps),(k,len(inp),round(sec*sfps))
     # Nonlinear median suppresses fireflies; modest temporal denoising leaves
     # skin/material contours intact. Min-interpolation reconstructs 24 fps
     # from actual independently ray-traced perspective/pose samples.
     vf=f"median=radius=1:planes=15,hqdn3d=4.5:4:5.5:4,nlmeans=s=5:p=3:r=7,eq=contrast=1.04:brightness=-0.013:saturation=.88,tpad=stop_mode=clone:stop_duration=0.5,minterpolate=fps=24:mi_mode=mci:mc_mode=obmc:me_mode=bilat:vsbmc=1,scale=864:486:flags=lanczos,setsar=1"
     run(['-filter_threads','2','-framerate',sfps,'-i',fr/(k+'-%04d.jpg'),'-vf',vf,'-frames:v',n,'-an','-c:v','libvpx','-threads',2,'-deadline','realtime','-cpu-used',6,'-crf',8,'-b:v','1400k','-g','48','-pix_fmt','yuv420p',temp])
    else:
     run(['-ss',start,'-i',src,'-frames:v',n,'-an','-c:v','libvpx','-threads',2,'-deadline','realtime','-cpu-used',6,'-crf',10,'-b:v','730k','-g',48,temp])
    segments.append(temp)
   lst=d/'edl.txt';lst.write_text('\n'.join("file '"+str(f)+"'" for f in segments))
   target=OUT/(fid+'.partial.webm')
   run(['-f','concat','-safe','0','-i',lst,'-i',src,'-map','0:v:0','-map','1:a:0','-c','copy','-shortest',target]);info=probe(target)
   assert abs(float(info['format']['duration'])-length)<.13,(fid,info)
   target.replace(target_movie)
   if fid=='chapter-2':
    # Re-encode the gentle tail to an exact frame boundary; the full source's
    # next VP8 keyframe may include a forbidden image if stream-copied.
    gentle=OUT/'chapter-2-gentle.webm';run(['-i',target_movie,'-t',23,'-map','0:v:0','-map','0:a:0','-c:v','libvpx','-threads',2,'-deadline','realtime','-cpu-used',6,'-crf',9,'-b:v','1000k','-c:a','libopus','-b:a','64k',gentle])
    assert abs(float(probe(gentle)['format']['duration'])-23)<.09
   print(fid,target_movie.stat().st_size,info['format']['duration'],flush=True)
if __name__=='__main__':main()
