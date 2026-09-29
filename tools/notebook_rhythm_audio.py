"""Generate the notebook's rhythm examples and attach their WAVs to the PDF."""
from pathlib import Path
from array import array
import html
import json
import math
import sys
import wave

OUT = Path(__file__).resolve().parents[1] / 'output/theory-notebook-v4'
RHYTHMS = [
    dict(name='前八后十六', units=[2, 1, 1], cells=['弹','延长','弹','弹'],
         instruction='前面一个八分音符+后面两个十六分音符的节奏型\n总时值为：一拍\n示范：循环播放四次', filename='01-front-eighth.wav'),
    dict(name='前十六后八', units=[1, 1, 2], cells=['弹','弹','弹','延长'],
         instruction='前面两个十六分音符+后面一个八分音符的节奏型\n总时值为：一拍\n示范：循环播放四次', filename='02-back-eighth.wav'),
    dict(name='小切分', units=[1, 2, 1], cells=['弹','弹','延长','弹'],
         instruction='八分音符被两个十六分音符包围住的节奏型，简称切分，把音切开了\n时值：一拍\n示范：循环播放四次', filename='03-syncopation.wav'),
]
RATE, BPM = 22050, 45


def tone(duration):
    # A pitched, gently decaying tone; every written attack is sounded once.
    n = round(duration * RATE)
    result = array('f')
    for i in range(n):
        t = i / RATE
        envelope = min(1, t / .004, (duration-t) / .018)
        phase = 2 * math.pi * 523.2511306 * t  # c² / C5
        value = (math.sin(phase)*math.exp(-2*t)
                 + .28*math.sin(2*phase)*math.exp(-5*t)
                 + .09*math.sin(3*phase)*math.exp(-8*t))
        result.append(.34 * envelope * value)
    return result


def build_audio():
    directory = OUT / 'audio'
    directory.mkdir(parents=True, exist_ok=True)
    beat = 60 / BPM
    total = 4*beat
    notes = {u: tone(u*beat/4) for u in [1,2]}
    examples = []
    for example in RHYTHMS:
        samples = array('f', [0]) * round(total*RATE)
        events = []
        def mix(signal, start):
            offset = round(start*RATE)
            for i,value in enumerate(signal):samples[offset+i] += value
        for b in range(4):
            slot = 0
            for units in example['units']:
                onset = (b+slot/4)*beat
                mix(notes[units],onset)
                events.append(dict(onset=onset,duration=units*beat/4,midi=72))
                slot += units
        peak = max(abs(v) for v in samples)
        assert peak < 1, 'Audio would clip'
        pcm = array('h', (round(v*32767) for v in samples))
        if sys.byteorder != 'little':pcm.byteswap()
        with wave.open(str(directory/example['filename']),'wb') as wav:
            wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(RATE)
            wav.writeframes(pcm.tobytes())
        examples.append(dict(**example,bpm=BPM,duration_seconds=total,peak=peak,
                             time_signature='4/4',repetitions=4,count_in_beats=0,metronome=False,events=events))
    (directory/'examples.json').write_text(json.dumps(examples,ensure_ascii=False,indent=2),encoding='utf-8')
    cards=''.join(f'<section><h2>{i:02} · {html.escape(e["name"])}</h2>'
                  f'<p>{html.escape(e["instruction"]).replace(chr(10),"<br>")}</p>'
                  f'<audio controls preload="metadata" src="{e["filename"]}"></audio></section>'
                  for i,e in enumerate(RHYTHMS,1))
    (directory/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1"><title>一拍里的三种节奏 · 听示范</title>'
        '<style>body{background:#fbf6ea;color:#354a54;font:18px/1.7 system-ui;margin:0}'
        'main{max-width:720px;padding:28px;margin:auto}section{background:#ddebe4;padding:20px;margin:20px 0;border-radius:12px}'
        'h1{font-size:28px}h2{font-size:23px;margin-top:0}audio{width:100%}</style><main>'
        '<h1>一拍里的三种节奏</h1><p>速度 45，四分音符为一拍，每小节四拍，音高 c²。'
        '每种节奏型连续弹四次，正好一小节。音频只有音符声。</p>'
        '<p>一拍分四小格。手落占前两格，手抬占后两格；一落一抬合起来是一拍。</p>'
        +cards+'</main></html>',encoding='utf-8')
    return examples


def attach_pdf_audio():
    import fitz
    links = json.loads((OUT/'audio-links.json').read_text(encoding='utf-8'))
    path = OUT/'乐理手札-学霸笔记-阅读版.pdf'
    with fitz.open(path) as doc:
        for link in links:
            data = (OUT/'audio'/link['filename']).read_bytes()
            page = doc[link['page']-1]
            x,y = link['x']*.6,link['y']*.6
            doc.embfile_add(link['filename'],data,filename=link['filename'],
                            ufilename=link['name']+'.wav',desc=link['name']+'，45 BPM，4/4，每种节奏型弹四次，仅音符声')
            page.add_file_annot((x,y),data,filename=link['filename'],ufilename=link['name']+'.wav',
                               desc=link['name']+'：打开或保存音频附件播放',icon='Speaker')
            page.insert_link({'kind':fitz.LINK_LAUNCH,'from':fitz.Rect(x+22,y-5,x+145,y+24),
                              'file':'audio/'+link['filename']})
        doc.saveIncr()
    print(json.dumps({'pdf_audio_attachments':len(links)}))


if __name__=='__main__':
    if '--attach' in sys.argv:attach_pdf_audio()
    else:
        examples=build_audio()
        print(json.dumps({'audio_files':len(examples),'seconds_each':examples[0]['duration_seconds']}))
