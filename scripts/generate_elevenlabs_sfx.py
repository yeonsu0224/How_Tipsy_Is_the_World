#!/usr/bin/env python3
"""elevenlabs-sfx.md 기준으로 잔 소리, 연도 짠, 클릭 대사를 만든다.

키는 프로젝트 .env의 ELEVENLABS_API_KEY만 읽는다. 출력하지 않는다.
이미 있는 보이스는 삭제하지 않는다. 나라 보이스가 없으면 Tipsy {국가}로 추가한다.
"""

from __future__ import annotations

import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "sfx"
API = "https://api.elevenlabs.io"

SETTINGS = {
    "normal": {"stability": 0.65, "style": 0.15, "speed": 1.0, "fallback_stability": 1.0},
    "tipsy": {"stability": 0.40, "style": 0.45, "speed": 1.08, "fallback_stability": 0.5},
    "drunk": {"stability": 0.25, "style": 0.70, "speed": 0.88, "fallback_stability": 0.0},
}

# 라이브러리 보이스로 대체하기 쉬운 나라일수록 뒤로 둔다.
CREATE_PRIORITY = ["THA", "KOR", "JAP", "RUS", "DEU", "GBR", "USA"]

# 계정에 나라별 억양 보이스가 없을 때의 대체. 서로 겹치지 않게 고른다.
PREFERRED_PREMADE = {
    "KOR": "Liam",
    "JAP": "Alice",
    "RUS": "Brian",
    "USA": "Will",
    "GBR": "Daniel",
    "THA": "Laura",
    "DEU": "Callum",
}

ACCENT_HINTS = {
    "KOR": ["korean", "korea"],
    "JAP": ["japanese", "japan"],
    "RUS": ["russian", "russia"],
    "USA": ["american", "general american"],
    "GBR": ["british", "english uk"],
    "THA": ["thai", "thailand"],
    "DEU": ["german", "germany"],
}

COUNTRIES = {
    "KOR": {
        "description": "Young Korean man, bright mid voice, friendly and clear, close-mic, dry studio. Natural Seoul Korean, no caricature.",
        "preview": "안녕하세요. 오늘은 잔을 가볍게 기울이며 짧게 인사를 건넵니다. 목소리는 젊고 밝고 분명하고, 가까운 거리에서 녹음한 것처럼 건조하고 깨끗합니다. 짠, 좋은 저녁입니다.",
        "lines": {
            "normal": "짠",
            "tipsy": "[giggling] 짠!",
            "drunk": "[slurred] 짜안 [hiccup]",
        },
    },
    "JAP": {
        "description": "Young Japanese woman, soft mid voice, polite and tidy, close-mic, dry studio. Natural Tokyo Japanese, calm and light.",
        "preview": "こんにちは。今日は杯を軽く合わせながら、落ち着いた声で短く挨拶をします。近くで録ったように乾いていて、やわらかく丁寧です。かんぱい。良い夜でありますように。",
        "lines": {
            "normal": "かんぱい。",
            "tipsy": "[giggling] かんぱい",
            "drunk": "[slurred] かんぱーい [hiccup]",
        },
    },
    "RUS": {
        "description": "Young Russian man, warm low voice, steady and rounded, close-mic, dry studio. Natural Russian, friendly rather than harsh.",
        "preview": "Здравствуйте. Сегодня я коротко поднимаю бокал и говорю теплым, низким, спокойным голосом. Запись сухая и близкая, без лишнего шума. Будем. Хорошего вечера.",
        "lines": {
            "normal": "Будем",
            "tipsy": "[chuckles] Будем",
            "drunk": "[slurred] Буудем [hiccup]",
        },
    },
    "USA": {
        "description": "Young American man, casual open voice, bright and relaxed, close-mic, dry studio. Neutral General American.",
        "preview": "Hey. Tonight I'm just lifting a glass and saying a short hello. The voice is casual, bright, and close to the mic, dry studio, no extra noise. Cheers.",
        "lines": {
            "normal": "Cheers",
            "tipsy": "[laughs] Cheers",
            "drunk": "[slurred] Cheeers [hiccup]",
        },
    },
    "GBR": {
        "description": "Young British man, dry understated voice, clear and a little reserved, close-mic, dry studio. Modern Southern British, not posh caricature.",
        "preview": "Hello. I'm raising a glass and keeping it brief. The voice is dry, understated, and close to the mic, modern and reserved, with no extra noise. Cheers.",
        "lines": {
            "normal": "Cheers",
            "tipsy": "[amused] Cheers",
            "drunk": "[slurred] Cheerzz [hiccup]",
        },
    },
    "THA": {
        "description": "Young Thai woman, bright playful voice, light and sunny, close-mic, dry studio. Natural Thai, cheerful and quick.",
        "preview": "สวัสดี วันนี้ขอพูดสั้น ๆ ด้วยน้ำเสียงสดใส บันทึกใกล้ไมค์ แห้งและสะอาด ไม่มีเสียงรบกวน ไชโย ขอให้เป็นคืนที่ดีนะ",
        "lines": {
            "normal": "ไชโย",
            "tipsy": "[giggling] ไชโย",
            "drunk": "[slurred] ไชโย [hiccup]",
        },
    },
    "DEU": {
        "description": "Young German man, hearty mid-low voice, clear and solid, close-mic, dry studio. Natural German, friendly and direct.",
        "preview": "Hallo. Ich hebe kurz das Glas und sage einen klaren Gruß. Die Stimme ist herzlich, fest und nah am Mikrofon, trocken und ohne Nebengeräusche. Prost. Einen schönen Abend.",
        "lines": {
            "normal": "Prost",
            "tipsy": "[laughs] Prost",
            "drunk": "[slurred] Prooost [hiccup]",
        },
    },
}

GLASSES = {
    "glass_kor": (0.9, "One tiny soju shot glass clink, bright and very short, close mic, dry, no reverb, no music, no voices."),
    "glass_jap": (0.9, "One delicate ceramic sake cup tap, soft and short, close mic, dry, no music, no voices."),
    "glass_rus": (0.9, "One heavy tumbler glass clink, low and short, close mic, dry, no music, no voices."),
    "glass_usa": (0.9, "One beer bottle clink, clean and casual, close mic, dry, no music, no voices."),
    "glass_gbr": (0.9, "One wine glass ping, clear and elegant, single note, close mic, dry, no music, no voices."),
    "glass_tha": (0.9, "A few ice cubes shift, then one light glass clink, close mic, dry, no music, no voices."),
    "glass_deu": (0.9, "One beer stein clink with a short ceramic knock, solid and brief, close mic, dry, no music, no voices."),
}

ROOMS = {
    "room_normal": (1.5, "Three tidy glass clinks in rhythm on a wooden table, small cheerful murmur, close, no music."),
    "room_tipsy": (1.8, "Overlapping glass clinks and light group giggles, timing slightly loose, close, no music."),
    "room_drunk": (2.0, "Messy glass clinks, one small hiccup, a glass set down a bit too hard, muffled friendly laughter, no music."),
}


class Stop(RuntimeError):
    pass


def scrub(text: str) -> str:
    return re.sub(r"sk_[A-Za-z0-9_-]+", "sk_[redacted]", text)


def load_key() -> str:
    env_path = ROOT / ".env"
    if not env_path.exists():
        raise SystemExit(".env 가 없습니다.")
    for line in env_path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        name, value = line.split("=", 1)
        if name.strip() == "ELEVENLABS_API_KEY":
            key = value.strip().strip('"').strip("'")
            if key:
                return key
    raise SystemExit("ELEVENLABS_API_KEY 가 없습니다.")


KEY = load_key()


def call(method: str, path: str, body=None, accept="application/json", timeout=180):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(API + path, data=data, method=method)
    req.add_header("xi-api-key", KEY)
    req.add_header("Accept", accept)
    if body is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return res.status, res.headers.get("Content-Type", ""), res.read()
    except urllib.error.HTTPError as err:
        return err.code, err.headers.get("Content-Type", ""), err.read()


def parse_error(raw: bytes) -> str:
    text = scrub(raw.decode("utf-8", "replace"))
    try:
        payload = json.loads(text)
    except json.JSONDecodeError:
        return text[:500]
    detail = payload.get("detail", payload)
    if isinstance(detail, dict):
        return scrub(detail.get("message") or json.dumps(detail, ensure_ascii=False)[:500])
    return scrub(str(detail))[:500]


def is_quota(raw: bytes) -> bool:
    text = raw.decode("utf-8", "replace").lower()
    return "quota_exceeded" in text or "exceeds your quota" in text or "insufficient credits" in text


def as_json(status: int, raw: bytes):
    if status >= 400:
        if status in (401, 402) or is_quota(raw):
            raise Stop(parse_error(raw))
        raise RuntimeError(parse_error(raw))
    return json.loads(raw.decode())


def fit_preview(text: str) -> str:
    extra = " Close microphone, dry studio, no music and no background noise."
    while len(text) < 100:
        text += extra
    return text[:1000]


def write_audio(path: Path, audio: bytes):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(audio)
    print(f"saved {path.relative_to(ROOT)} ({len(audio)} bytes)", flush=True)


def have_file(path: Path) -> bool:
    return path.exists() and path.stat().st_size > 800


def generate_sfx(name: str, folder: str, duration: float, prompt: str, model_id: str | None):
    path = OUT / folder / f"{name}.mp3"
    if have_file(path):
        print(f"skip {path.relative_to(ROOT)}", flush=True)
        return
    body = {"text": prompt, "duration_seconds": duration, "prompt_influence": 0.5}
    if model_id:
        body["model_id"] = model_id
    status, _ctype, raw = call(
        "POST",
        "/v1/sound-generation?output_format=mp3_44100_128",
        body,
        accept="audio/mpeg",
    )
    if status >= 400 and model_id and b"model" in raw.lower():
        body.pop("model_id", None)
        status, _ctype, raw = call(
            "POST",
            "/v1/sound-generation?output_format=mp3_44100_128",
            body,
            accept="audio/mpeg",
        )
    if status >= 400:
        if status in (401, 402) or is_quota(raw):
            raise Stop(parse_error(raw))
        raise RuntimeError(parse_error(raw))
    if raw[:1] in (b"{", b"["):
        raise RuntimeError(parse_error(raw))
    write_audio(path, raw)


def list_voices():
    status, _ctype, raw = call("GET", "/v1/voices")
    payload = as_json(status, raw)
    return payload.get("voices") or []


def subscription():
    status, _ctype, raw = call("GET", "/v1/user")
    payload = as_json(status, raw)
    sub = payload.get("subscription") or {}
    return {
        "tier": sub.get("tier"),
        "character_count": sub.get("character_count"),
        "character_limit": sub.get("character_limit"),
        "voice_slots_used": sub.get("voice_slots_used"),
        "voice_limit": sub.get("voice_limit"),
    }


def find_ttv_model() -> str | None:
    status, _ctype, raw = call("GET", "/v1/models")
    if status >= 400:
        return None
    models = json.loads(raw.decode())
    ids = [item.get("model_id", "") for item in models]
    print("models", ", ".join(ids), flush=True)
    for preferred in ("eleven_ttv_v3", "eleven_multilingual_ttv_v2", "eleven_ttv_v2"):
        if preferred in ids:
            return preferred
    for model_id in ids:
        if "ttv" in model_id or "text_to_voice" in model_id:
            return model_id
    return None


def find_sfx_model() -> str | None:
    status, _ctype, raw = call("GET", "/v1/models")
    if status >= 400:
        return "eleven_text_to_sound_v2"
    ids = [item.get("model_id", "") for item in json.loads(raw.decode())]
    for preferred in ("eleven_text_to_sound_v2", "eleven_text_to_sound_v0"):
        if preferred in ids:
            return preferred
    return "eleven_text_to_sound_v2"


def design_voice(country_id: str, model_id: str | None) -> str:
    spec = COUNTRIES[country_id]
    body = {
        "voice_description": spec["description"],
        "text": fit_preview(spec["preview"]),
        "auto_generate_text": False,
    }
    if model_id:
        body["model_id"] = model_id
    status, _ctype, raw = call("POST", "/v1/text-to-voice/design", body, timeout=180)
    if status == 404:
        status, _ctype, raw = call("POST", "/v1/voice-generation/generate-voice", body, timeout=180)
    if status >= 400 and model_id and b"model" in raw.lower():
        body.pop("model_id", None)
        status, _ctype, raw = call("POST", "/v1/text-to-voice/design", body, timeout=180)
    preview = as_json(status, raw)
    previews = preview.get("previews") or []
    if not previews:
        raise RuntimeError(f"{country_id} 프리뷰가 비었습니다.")
    generated_id = previews[0].get("generated_voice_id")
    if not generated_id:
        raise RuntimeError(f"{country_id} generated_voice_id 가 없습니다.")
    create_body = {
        "voice_name": f"Tipsy {country_id}",
        "voice_description": spec["description"],
        "generated_voice_id": generated_id,
    }
    status, _ctype, raw = call("POST", "/v1/text-to-voice", create_body)
    if status == 404:
        status, _ctype, raw = call("POST", "/v1/voice-generation/create-voice", create_body)
    created = as_json(status, raw)
    voice_id = created.get("voice_id")
    if not voice_id:
        raise RuntimeError(f"{country_id} voice_id 가 없습니다.")
    print(f"added voice Tipsy {country_id}", flush=True)
    return voice_id


def score_premade(voice: dict, country_id: str) -> int:
    labels = voice.get("labels") or {}
    blob = " ".join(
        [
            str(voice.get("name") or ""),
            str(labels.get("accent") or ""),
            str(labels.get("description") or ""),
            str(labels.get("age") or ""),
            str(labels.get("language") or ""),
            str(voice.get("description") or ""),
        ]
    ).lower()
    score = 0
    for hint in ACCENT_HINTS[country_id]:
        if hint in blob:
            score += 5
    if "young" in blob:
        score += 2
    if voice.get("category") == "premade":
        score += 1
    return score


def pick_premade(voices: list, country_id: str, used: set[str]) -> dict:
    pool = [voice for voice in voices if voice.get("category") == "premade"]
    preferred = PREFERRED_PREMADE.get(country_id, "")
    pool.sort(
        key=lambda voice: (
            preferred.lower() in str(voice.get("name") or "").lower(),
            score_premade(voice, country_id),
        ),
        reverse=True,
    )
    for voice in pool:
        voice_id = voice.get("voice_id")
        if voice_id and voice_id not in used:
            return voice
    raise RuntimeError(f"{country_id} 에 쓸 라이브러리 보이스가 없습니다.")


def strip_tags(text: str) -> str:
    return re.sub(r"\s*\[[^\]]*\]\s*", " ", text).strip()


def synthesize(voice_id: str, country_id: str, state: str, text: str, model_id: str):
    path = OUT / "voices" / f"{country_id.lower()}_{state}.mp3"
    if have_file(path):
        print(f"skip {path.relative_to(ROOT)}", flush=True)
        return
    setting = SETTINGS[state]
    spoken = text if model_id == "eleven_v3" else strip_tags(text)
    attempts = [
        {
            "text": spoken,
            "model_id": model_id,
            "voice_settings": {
                "stability": setting["stability"],
                "similarity_boost": 0.8,
                "style": setting["style"],
                "use_speaker_boost": True,
                "speed": setting["speed"],
            },
        },
        {
            "text": spoken,
            "model_id": model_id,
            "voice_settings": {
                "stability": setting["fallback_stability"],
                "similarity_boost": 0.75,
            },
        },
    ]
    if model_id == "eleven_v3":
        attempts.append(
            {
                "text": strip_tags(text),
                "model_id": "eleven_multilingual_v2",
                "voice_settings": {
                    "stability": setting["stability"],
                    "similarity_boost": 0.8,
                    "style": setting["style"],
                    "use_speaker_boost": True,
                    "speed": setting["speed"],
                },
            }
        )
    last = "unknown"
    for body in attempts:
        status, _ctype, raw = call(
            "POST",
            f"/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128",
            body,
            accept="audio/mpeg",
        )
        if status < 400 and raw[:1] not in (b"{", b"["):
            write_audio(path, raw)
            return
        last = parse_error(raw)
        if status in (401, 402) or is_quota(raw):
            raise Stop(last)
        print(f"retry {country_id} {state}: {last}", flush=True)
    raise RuntimeError(last)


def main():
    for spec in COUNTRIES.values():
        spec["preview"] = fit_preview(spec["preview"])

    sub = subscription()
    print(
        "account",
        json.dumps(sub, ensure_ascii=False),
        flush=True,
    )
    voices = list_voices()
    print(f"voices {len(voices)}", flush=True)
    for voice in voices:
        if voice.get("category") != "premade":
            print(
                "keep",
                voice.get("category"),
                voice.get("name"),
                flush=True,
            )

    sfx_model = find_sfx_model()
    print("sfx_model", sfx_model, flush=True)
    errors = []
    for name, (duration, prompt) in {**GLASSES, **ROOMS}.items():
        folder = "glasses" if name.startswith("glass_") else "room"
        try:
            generate_sfx(name, folder, duration, prompt, sfx_model)
            time.sleep(0.35)
        except Stop:
            raise
        except Exception as err:
            errors.append(f"{name}: {err}")
            print("FAIL", name, scrub(str(err)), flush=True)

    by_name = {voice.get("name"): voice for voice in voices}
    assigned = {}
    for country_id in COUNTRIES:
        current = by_name.get(f"Tipsy {country_id}")
        if current and current.get("voice_id"):
            assigned[country_id] = {
                "voice_id": current["voice_id"],
                "name": current.get("name"),
                "source": "existing",
            }
            print(f"reuse {current.get('name')}", flush=True)

    free = max(0, int(sub["voice_limit"] or 0) - int(sub["voice_slots_used"] or 0))
    needed = [country_id for country_id in CREATE_PRIORITY if country_id not in assigned]
    if os.environ.get("SKIP_VOICE_DESIGN") == "1":
        to_create = []
        to_library = needed
    else:
        to_create = needed[:free]
        to_library = needed[free:]
    print(
        f"voice slots free {free}; add {to_create or '-'}; library {to_library or '-'}",
        flush=True,
    )

    ttv_model = find_ttv_model()
    print("ttv_model", ttv_model, flush=True)
    for country_id in to_create:
        try:
            voice_id = design_voice(country_id, ttv_model)
            assigned[country_id] = {
                "voice_id": voice_id,
                "name": f"Tipsy {country_id}",
                "source": "created",
            }
            time.sleep(0.4)
        except Stop as err:
            message = scrub(str(err))
            if "permission" not in message.lower() and "voice_generation" not in message.lower():
                raise
            print("FAIL voice", country_id, message, flush=True)
            errors.append(f"voice {country_id}: {message}")
            to_library.extend(
                country for country in to_create if country not in assigned and country not in to_library
            )
            break
        except Exception as err:
            message = scrub(str(err))
            print("FAIL voice", country_id, message, flush=True)
            errors.append(f"voice {country_id}: {message}")
            to_library.append(country_id)
            if "voice_limit" in message.lower() or "slot" in message.lower() or "permission" in message.lower():
                to_library.extend(
                    country for country in to_create if country not in assigned and country not in to_library
                )
                break

    used_ids = {item["voice_id"] for item in assigned.values()}
    voices = list_voices()
    for country_id in to_library:
        if country_id in assigned:
            continue
        try:
            voice = pick_premade(voices, country_id, used_ids)
            used_ids.add(voice["voice_id"])
            assigned[country_id] = {
                "voice_id": voice["voice_id"],
                "name": voice.get("name"),
                "source": "premade",
            }
            print(f"library {country_id} -> {voice.get('name')}", flush=True)
        except Exception as err:
            errors.append(f"library {country_id}: {err}")
            print("FAIL library", country_id, scrub(str(err)), flush=True)

    tts_model = "eleven_v3"
    for country_id, spec in COUNTRIES.items():
        voice = assigned.get(country_id)
        if not voice:
            errors.append(f"tts {country_id}: voice missing")
            continue
        for state, text in spec["lines"].items():
            try:
                synthesize(voice["voice_id"], country_id, state, text, tts_model)
                time.sleep(0.3)
            except Stop:
                raise
            except Exception as err:
                errors.append(f"{country_id} {state}: {err}")
                print("FAIL", country_id, state, scrub(str(err)), flush=True)

    manifest = {
        "voices": assigned,
        "note": "기존 보이스는 삭제하지 않았다. voice_generation 권한이 없으면 라이브러리 보이스로 대사를 만든다.",
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    try:
        after = subscription()
        print("account_after", json.dumps(after, ensure_ascii=False), flush=True)
    except Exception as err:
        print("account_after_failed", scrub(str(err)), flush=True)
    if errors:
        print("DONE with errors", len(errors), flush=True)
        for item in errors:
            print(" -", scrub(item), flush=True)
        return 1
    print("DONE", flush=True)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Stop as err:
        print("STOP", scrub(str(err)), flush=True)
        sys.exit(2)
