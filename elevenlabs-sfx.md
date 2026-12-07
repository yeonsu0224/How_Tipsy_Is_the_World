# 효과음 — ElevenLabs 프롬프트

클릭할 때 들리는 목소리는 캐릭터 7명 × 상태 3단계, **21개**만 받는다.
잔 소리와 연도가 바뀔 때의 짠은 공유 효과음으로 두고, 상태 차이는 재생 속도와 음색으로 나눈다.

입장, 카드 닫기, 사선 소리는 이미 Web Audio로 들어가 있다 (`src/lib/playEnterSound.js`).

일레븐랩스 사운드 이펙트는 같은 사람을 세 번 뽑기 어렵다. 목소리는 보이스를 나라에 하나씩 고정한 뒤 TTS로 3상태를 만들고, 사운드 이펙트는 잔이랑 단체 짠에만 쓴다.

## 받을 목록

| 종류 | 개수 | 어디서 |
| --- | --- | --- |
| 나라별 보이스 | 7 | Voice Design, 한 번만 |
| 클릭 대사 | 21 | 그 보이스로 TTS, 상태 3개 |
| 잔 소리 | 7 | Sound Effects, 나라당 1개 |
| 연도 전환 짠 | 3 | Sound Effects, 방 전체 상태 |

## 재생 규칙

잔은 클릭할 때 목소리 뒤에 겹친다. 파일은 나라당 하나이고, 상태는 재생으로 나눈다.

| 상태 | 잔 재생 |
| --- | --- |
| 맨정신 `normal` | 속도 1.0 |
| 알딸딸 `tipsy` | 속도 1.08, 잔 소리를 80ms 늦게 한 번 더 |
| 만취 `drunk` | 속도 0.86, 로우패스 |

자리를 비운 캐릭터는 같은 파일을 더 작게, 먹먹하게 재생한다.

연도가 바뀔 때의 짠은 그 해에 방에 앉은 사람들의 상태 비중으로 고른다. 만취가 많으면 `room_drunk`, 알딸딸이 많으면 `room_tipsy`, 아니면 `room_normal`.

## 파일 이름

```
voices/kor_normal.mp3
voices/kor_tipsy.mp3
voices/kor_drunk.mp3
glasses/glass_kor.mp3
room/room_normal.mp3
room/room_tipsy.mp3
room/room_drunk.mp3
```

나라 코드는 `KOR` `JAP` `RUS` `USA` `GBR` `THA` `DEU`. 파일명에서는 소문자로 쓴다.

같은 나라 세 상태는 이어서 뽑는다. 목소리가 다른 사람처럼 들리면 그 나라 보이스만 다시 고른다. 클릭이 너무 똑같으면 그때 나라당 한 테이크만 더 받는다.

---

## 1. 보이스 (나라당 1개)

Voice Design에 아래 문장을 넣는다. 한 번 고른 voice id는 그 나라의 세 상태에 그대로 쓴다.

### 한국 `KOR`

```
Young Korean man, bright mid voice, friendly and clear, close-mic, dry studio. Natural Seoul Korean, no caricature.
```

### 일본 `JAP`

```
Young Japanese woman, soft mid voice, polite and tidy, close-mic, dry studio. Natural Tokyo Japanese, calm and light.
```

### 러시아 `RUS`

```
Young Russian man, warm low voice, steady and rounded, close-mic, dry studio. Natural Russian, friendly rather than harsh.
```

### 미국 `USA`

```
Young American man, casual open voice, bright and relaxed, close-mic, dry studio. Neutral General American.
```

### 영국 `GBR`

```
Young British man, dry understated voice, clear and a little reserved, close-mic, dry studio. Modern Southern British, not posh caricature.
```

### 태국 `THA`

```
Young Thai woman, bright playful voice, light and sunny, close-mic, dry studio. Natural Thai, cheerful and quick.
```

### 독일 `DEU`

```
Young German man, hearty mid-low voice, clear and solid, close-mic, dry studio. Natural German, friendly and direct.
```

---

## 2. 클릭 대사 (보이스 고정 후)

모델은 **Eleven v3**. 나라마다 보이스를 고정하고, 텍스트와 설정만 바꾼다.

| 상태 | stability | style | speed | 파일 접미사 |
| --- | --- | --- | --- | --- |
| 맨정신 | 65 | 15 | 1.0 | `_normal` |
| 알딸딸 | 40 | 45 | 1.08 | `_tipsy` |
| 만취 | 25 | 70 | 0.88 | `_drunk` |

대괄호 태그를 말로 읽어 버리면 태그만 지우고, 위 설정으로 다시 뽑는다.

### 한국 `KOR`

| 상태 | 텍스트 |
| --- | --- |
| 맨정신 | `짠` |
| 알딸딸 | `[giggling] 짠!` |
| 만취 | `[slurred] 짜안 [hiccup]` |

### 일본 `JAP`

| 상태 | 텍스트 |
| --- | --- |
| 맨정신 | `かんぱい。` |
| 알딸딸 | `[giggling] かんぱい` |
| 만취 | `[slurred] かんぱーい [hiccup]` |

### 러시아 `RUS`

| 상태 | 텍스트 |
| --- | --- |
| 맨정신 | `Будем` |
| 알딸딸 | `[chuckles] Будем` |
| 만취 | `[slurred] Буудем [hiccup]` |

### 미국 `USA`

| 상태 | 텍스트 |
| --- | --- |
| 맨정신 | `Cheers` |
| 알딸딸 | `[laughs] Cheers` |
| 만취 | `[slurred] Cheeers [hiccup]` |

### 영국 `GBR`

| 상태 | 텍스트 |
| --- | --- |
| 맨정신 | `Cheers` |
| 알딸딸 | `[amused] Cheers` |
| 만취 | `[slurred] Cheerzz [hiccup]` |

### 태국 `THA`

| 상태 | 텍스트 |
| --- | --- |
| 맨정신 | `ไชโย` |
| 알딸딸 | `[giggling] ไชโย` |
| 만취 | `[slurred] ไชโย [hiccup]` |

### 독일 `DEU`

| 상태 | 텍스트 |
| --- | --- |
| 맨정신 | `Prost` |
| 알딸딸 | `[laughs] Prost` |
| 만취 | `[slurred] Prooost [hiccup]` |

---

## 3. 잔 소리

Sound Effects. 길이 막대는 **1초 안쪽**. 프롬프트의 dry / no music / no voices는 그대로 둔다.

### 한국 `glass_kor`

```
One tiny soju shot glass clink, bright and very short, close mic, dry, no reverb, no music, no voices.
```

### 일본 `glass_jap`

```
One delicate ceramic sake cup tap, soft and short, close mic, dry, no music, no voices.
```

### 러시아 `glass_rus`

```
One heavy tumbler glass clink, low and short, close mic, dry, no music, no voices.
```

### 미국 `glass_usa`

```
One beer bottle clink, clean and casual, close mic, dry, no music, no voices.
```

### 영국 `glass_gbr`

```
One wine glass ping, clear and elegant, single note, close mic, dry, no music, no voices.
```

### 태국 `glass_tha`

```
A few ice cubes shift, then one light glass clink, close mic, dry, no music, no voices.
```

### 독일 `glass_deu`

```
One beer stein clink with a short ceramic knock, solid and brief, close mic, dry, no music, no voices.
```

---

## 4. 연도가 바뀔 때

Sound Effects. 방 전체 소리라 나라별로 나누지 않는다.

### 맨정신 `room_normal` — 1.5초

```
Three tidy glass clinks in rhythm on a wooden table, small cheerful murmur, close, no music.
```

### 알딸딸 `room_tipsy` — 1.8초

```
Overlapping glass clinks and light group giggles, timing slightly loose, close, no music.
```

### 만취 `room_drunk` — 2초

```
Messy glass clinks, one small hiccup, a glass set down a bit too hard, muffled friendly laughter, no music.
```
