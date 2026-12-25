"""Rebuild the seven original environmental recordings in public/audio.
Optional authoring tool: Python 3 + numpy. No sample packs, voices or music.
Game builds use the checked-in 22.05 kHz PCM files without running this script.
"""
from pathlib import Path
import wave
import numpy as np

SR = 22050
OUT = Path(__file__).resolve().parents[1] / 'public' / 'audio'
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(221968)
TAU = np.pi * 2
def time(s): return np.arange(round(s * SR)) / SR
def noise(t,lo,hi):
    n = rng.standard_normal(len(t))
    freq = np.fft.rfftfreq(len(n), 1/SR)
    filt = np.minimum(1, (freq / lo)**2) * np.minimum(1,(hi / np.maximum(1, freq))**3)
    a = np.fft.irfft(np.fft.rfft(n)*filt,n=len(n))
    return a / max(.001, np.std(a))
def place(base,s,clip,gain=1,pan=0):
    i=int(s*SR); n=min(len(clip),len(base)-i)
    if n<=0:return
    base[i:i+n] += gain * clip[:n,None] * np.sqrt([(1-pan)/2,(1+pan)/2])
def save(name,data):
    data=np.asarray(data)
    with wave.open(str(OUT/(name+'.wav')),'wb') as f:
        f.setnchannels(1 if data.ndim==1 else data.shape[1]);f.setsampwidth(2);f.setframerate(SR)
        f.writeframes((np.clip(data,-.96,.96)*32767).round().astype('<i2').tobytes())
def drip(f):
    t=time(.28)
    return (np.sin(TAU*(f*t+f*.019*(1-np.exp(-t*50))))+.26*np.sin(TAU*f*2.13*t))*np.exp(-t*28)*np.minimum(1,t/.002)
def timber(t,f):
    # Two short, inharmonic panel resonances, with a palm/wood transient.
    return ((np.sin(TAU*f*t)*.88+np.sin(TAU*f*2.37*t)*.28)*np.exp(-t*18)+noise(t,450,2400)*np.exp(-t*74)*.28)*np.minimum(1,t/.0016)
def seam(a):
    n=int(.35*SR);w=np.linspace(0,1,n)[:,None]
    # Beginning is the next sample after the loop's last, then returns to head.
    return np.vstack((a[-n:]*(1-w)+a[:n]*w,a[n:-n]))
for yard in (False,True):
    t=time(14.35);n=len(t)
    wav=np.zeros((n,2))
    for ear in range(2):
        # Wide roof runoff outside / distant eaves and moving air indoors.
        wav[:,ear] += (.058 if yard else .033)*noise(t,310 if yard else 145,2900 if yard else 820)*(.84+.16*np.sin(TAU*.15*t + ear/3))
        wav[:,ear] += (.021 if yard else .032)*noise(t,85,460)*(.76+.24*np.sin(TAU*.22*t-.7))
    for i,s in enumerate((.13,.84,2.17,3.78,4.02,5.94,7.41,7.76,9.44,11.48,12.88,13.7) if yard else (.45,2.13,5.86,7.12,10.92,13.61)):
        place(wav,s,drip(rng.uniform(740,1440) if yard else rng.uniform(420,820)),rng.uniform(.09,.21) if yard else rng.uniform(.055,.11),rng.uniform(-.8,.8))
    if not yard:
        for s,amp in ((1.55,.105),(6.84,.066),(12.7,.083)):
            place(wav,s,timber(time(.31),rng.uniform(160,245)),amp, .62)
    else:
        # Insect pulses, not a pitched score.
        for s in (2.4,4.65,8.96,11.84):
            t2=time(.62)
            carrier = noise(t2,3400,4600)
            burst = (.5+.5*np.sin(TAU*31*t2))**6 * np.sin(np.pi*np.arange(len(t2))/len(t2))**2
            place(wav,s,carrier*burst,.045,-.68)
    save('courtyard' if yard else 'timber-room',seam(wav))
# Short fibers bending, inharmonic strike and dragged wood. No preceding cue.
for kind in ('shutter','ceramic','chair'):
    t=time(1.32)
    if kind=='shutter':
        a=timber(t,122)*.55+noise(t,1100,3600)*np.exp(-t*12)*.18*np.minimum(1,t/.002)
        for shift,mult in ((.071,.43),(.168,.23),(.29,.12)):
            i=int(shift*SR);a[i:]+=timber(t[:len(t)-i],195)*mult
    elif kind=='ceramic':
        a=noise(t,900,4800)*np.exp(-t*60)*.28
        for f,dec,g in ((465,11,.36),(917,13,.27),(1325,18,.18),(1698,22,.13),(2440,27,.10)):
            a+=g*np.sin(TAU*f*t)*np.exp(-dec*t)
        a+=.16*noise(t,550,2200)*np.exp(-np.abs(t-.16)*25)
    else:
        a=.54*timber(t,125)+(.5+.5*np.sin(TAU*(27*t+28*t*t)))**2*noise(t,530,1940)*np.exp(-4*t)*.30
        i=int(.46*SR);a[i:]+=.33*timber(t[:-i],173)
    a*=np.minimum(1,t/.0018)
    # Small, uneven room reflections.
    orig=a.copy()
    for delay,mul in ((.041,.21),(.089,.15),(.127,.08),(.213,.055)):
        i=int(delay*SR);a[i:]+=orig[:-i]*mul
    save(kind,a/max(.2,np.max(np.abs(a)))*.83)
t=time(.48);env=np.sin(np.pi*t/.48)**2*(.2+.8*np.abs(np.sin(TAU*(12*t+17*t*t)))**3)
save('paper',noise(t,900,4300)*env*.105)
# Shoe sole on wet boards; a soft heel, then cloth and short grit, not a kick drum.
t=time(.32)
s=.28*timber(t,106)+.18*noise(t,220,1450)*np.exp(-22*t)*np.minimum(1,t/.008)
s+=.03*noise(t,730,2300)*np.exp(-np.abs(t-.096)*25)
save('step',s)
