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
         instruction='前面一个八分音符+后面两个十六分音符的节奏型\n总时值为：一拍\n示范：循环播放四次', filename='01-front-eighth.wav', bpm=45, repetitions=4),
    dict(name='前十六后八', units=[1, 1, 2], cells=['弹','弹','弹','延长'],
         instruction='前面两个十六分音符+后面一个八分音符的节奏型\n总时值为：一拍\n示范：循环播放四次', filename='02-back-eighth.wav', bpm=45, repetitions=4),
    dict(name='小切分', units=[1, 2, 1], cells=['弹','弹','延长','弹'],
         instruction='八分音符被两个十六分音符包围住的节奏型，简称切分，把音切开。重拍在中间，形成切分感。\n时值：一拍\n示范：循环播放四次', filename='03-syncopation.wav', bpm=45, repetitions=4),
]
DOTTED_RHYTHMS = [
    dict(name='大附点', units=[6, 2], bpm=60, repetitions=2,
         instruction='附点四分音符 + 八分音符，每组两拍。\n两组正好一小节，先听再弹，慢慢来！', filename='04-dotted-quarter.wav'),
    dict(name='小附点', units=[3, 1], bpm=50, repetitions=4,
         instruction='附点八分音符 + 十六分音符，每组一拍。\n四组正好一小节，稳住长音，你可以的！', filename='05-dotted-eighth.wav'),
]
TIED_RHYTHM = dict(name='延音线', units=[12, 4], units_per_beat=4,
    written_units=[8, 4, 4], ties=[[0, 1]], bpm=70, repetitions=1, metronome=True,
    instruction='二分音符与后面的四分音符用延音线相连，合起来保持三拍。\n只在第 1、4 拍落键；节拍器每拍响一次。', filename='06-tied-notes.wav')
TRIPLET_RHYTHM = dict(name='三连音与四分音符', units=[1, 1, 1, 3, 1, 1, 1, 3],
    units_per_beat=3, bpm=60, repetitions=1, metronome=False,
    instruction='第 1、3 拍各弹一组三连音，第 2、4 拍各弹一个四分音符。\n一小节共四拍，只有音符声。', filename='07-triplet-quarter.wav')
RATE = 22050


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


def metronome_click(accent):
    frequency = 1800 if accent else 1400
    level = .20 if accent else .14
    return array('f', (level * min(1, i/(RATE*.002)) * math.exp(-i/(RATE*.007))
                      * math.sin(2*math.pi*frequency*i/RATE) for i in range(round(.04*RATE))))


def build_audio():
    directory = OUT / 'audio'
    directory.mkdir(parents=True, exist_ok=True)
    examples = []
    for definition in RHYTHMS + DOTTED_RHYTHMS + [TIED_RHYTHM, TRIPLET_RHYTHM]:
        example = dict(units_per_beat=4, metronome=False)
        example.update(definition)
        beat = 60 / example['bpm']
        subdivision = example['units_per_beat']
        group_units = sum(example['units'])
        assert group_units * example['repetitions'] == 4*subdivision
        total = 4*beat
        notes = {u: tone(u*beat/subdivision) for u in set(example['units'])}
        samples = array('f', [0]) * round(total*RATE)
        events = []
        def mix(signal, start):
            offset = round(start*RATE)
            for i,value in enumerate(signal):samples[offset+i] += value
        for b in range(example['repetitions']):
            slot = 0
            for units in example['units']:
                onset = (b*group_units+slot)*beat/subdivision
                mix(notes[units],onset)
                events.append(dict(onset=onset,duration=units*beat/subdivision,midi=72))
                slot += units
        clicks = []
        if example['metronome']:
            for b in range(4):
                mix(metronome_click(b==0), b*beat)
                clicks.append(dict(onset=b*beat, accent=b==0))
        peak = max(abs(v) for v in samples)
        assert peak < 1, 'Audio would clip'
        pcm = array('h', (round(v*32767) for v in samples))
        if sys.byteorder != 'little':pcm.byteswap()
        with wave.open(str(directory/example['filename']),'wb') as wav:
            wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(RATE)
            wav.writeframes(pcm.tobytes())
        examples.append(dict(**example,duration_seconds=total,peak=peak,
                             time_signature='4/4',count_in_beats=0,events=events,clicks=clicks))
    (directory/'examples.json').write_text(json.dumps(examples,ensure_ascii=False,indent=2),encoding='utf-8')
    cards=''.join(f'<section><h2>{i:02} · {html.escape(e["name"])}</h2>'
                  f'<p>速度 {e["bpm"]} BPM · 4/4 · c² · {"带节拍器" if e["metronome"] else "仅音符声"}</p>'
                  f'<p>{html.escape(e["instruction"]).replace(chr(10),"<br>")}</p>'
                  f'<audio controls preload="metadata" src="{e["filename"]}"></audio></section>'
                  for i,e in enumerate(examples,1))
    (directory/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1"><title>乐理手札 · 节奏示范</title>'
        '<style>body{background:#fbf6ea;color:#354a54;font:18px/1.7 system-ui;margin:0}'
        'main{max-width:720px;padding:28px;margin:auto}section{background:#ddebe4;padding:20px;margin:20px 0;border-radius:12px}'
        'h1{font-size:28px}h2{font-size:23px;margin-top:0}audio{width:100%}</style><main>'
        '<h1>乐理手札 · 节奏示范</h1><p>四分音符为一拍，每小节四拍，音高 c²。'
        '每段示范一小节，速度见各段标注。延音线示范带节拍器。</p>'
        +cards+'</main></html>',encoding='utf-8')
    return examples


def attach_pdf_audio():
    import fitz
    links = json.loads((OUT/'audio-links.json').read_text(encoding='utf-8'))
    examples = {e['filename']: e for e in json.loads((OUT/'audio/examples.json').read_text(encoding='utf-8'))}
    path = OUT/'乐理手札-学霸笔记-阅读版.pdf'
    with fitz.open(path) as doc:
        for link in links:
            data = (OUT/'audio'/link['filename']).read_bytes()
            page = doc[link['page']-1]
            x,y = link['x']*.6,link['y']*.6
            example = examples[link['filename']]
            sound = '带节拍器' if example['metronome'] else '仅音符声'
            doc.embfile_add(link['filename'],data,filename=link['filename'],
                            ufilename=link['name']+'.wav',desc=f'{link["name"]}，{example["bpm"]} BPM，4/4，{example["repetitions"]} 组，{sound}')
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
