"""Turns a plain-text question sheet into JSON for the app.

Usage: python3 scripts/build-questions.py PREFIX out.json sheet.txt [more.txt]
Format:  @section|topic   ? difficulty question   # exhibit line
         = right answer   - wrong answer          ! explanation
Two or more "=" lines make a "choose all that apply" question.
"""
import json, re, sys

prefix, out, *sheets = sys.argv[1:]
curly = lambda s: re.sub(r"(?<=\w)'(?=\w)|(?<=s)'(?= )", '’', s)
rows, q = [], None
section = topic = None
for sheet in sheets:
    for n, line in enumerate(open(sheet, encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if not line:
            continue
        mark, text = line[0], line[2:]
        if mark == '@':
            section, topic = line[1:].split('|')
        elif mark == '?':
            q = {'d': int(text[0]), 'q': text[2:], 'x': [], 'r': [], 'w': [], 'e': '', 's': int(section), 't': topic}
            rows.append(q)
        elif mark in '#=-!':
            if mark == '!':
                q['e'] = text
            else:
                q[{'#': 'x', '=': 'r', '-': 'w'}[mark]].append(text)
        else:
            sys.exit(f'{sheet}:{n}: unknown line: {line}')
made, count = [], {}
for q in rows:
    if not (q['r'] and q['e'] and len(q['r']) + len(q['w']) == 4):
        sys.exit(f"Incomplete: {q['q']}")
    if (len(q['r']) == 2) != ('TWO' in q['q']):
        sys.exit(f"Say TWO when there are two answers: {q['q']}")
    count[q['s']] = count.get(q['s'], 0) + 1
    item = {'id': f"{prefix}{q['s']}-{count[q['s']]:03}", 'topic': q['s'], 'subtopic': q['t'], 'type': 'multi' if len(q['r']) > 1 else 'single', 'difficulty': q['d'], 'question': curly(q['q'])}
    if q['x']:
        item['exhibit'] = '\n'.join(q['x'])
    item.update(options=[curly(o) for o in q['r'] + q['w']], answer=list(range(len(q['r']))) if len(q['r']) > 1 else 0, explanation=curly(q['e']), source='original')
    made.append(item)
json.dump(made, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(made), 'questions', count)
