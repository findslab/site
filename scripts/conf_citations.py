"""Generate citation strings for conference entries in pubs.json from structured fields.

Usage: python scripts/conf_citations.py [--check] [--write] [--only TITLE_PREFIX ...]
"""
import json, re, sys, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBS = ROOT / 'public/data/pubs.json'
AUTH = ROOT / 'public/data/authors.json'

MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
MLA_MON = ['Jan.','Feb.','Mar.','Apr.','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.']
VAN_MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']


def split_name(full):
    parts = full.split()
    return ' '.join(parts[:-1]), parts[-1]


def initials(given, sep='. ', end='.'):
    out = []
    for g in given.split():
        sub = g.split('-')
        out.append('-'.join(s[0].upper() + '.' for s in sub))
    s = ' '.join(out)
    if sep == '.':
        s = s.replace('. ', '.')
    return s


def van_initials(given):
    return ''.join(s[0].upper() for g in given.split() for s in g.split('-'))


def join_list(items, last_sep, two_sep=None, oxford=True):
    if len(items) == 1:
        return items[0]
    if len(items) == 2:
        return items[0] + (two_sep if two_sep is not None else last_sep) + items[1]
    return ', '.join(items[:-1]) + (',' if oxford else '') + last_sep + items[-1]


def venue_plain(v):
    return re.sub(r'\s*\((?:[A-Z][A-Za-z&\-]*)\)', '', v).strip()


STOP = {'a', 'an', 'the', 'on', 'of', 'for', 'in', 'to', 'and', 'with', 'via', 'from', 'by', 'at', 'is', 'are'}


def key_words(title):
    words = [re.sub(r'[^a-z0-9]', '', w.lower()) for w in re.split(r'[\s\-\u2011\u2013\u2014:]+', title)]
    return [w for w in words if w and w not in STOP] or ['paper']


def make_key(last, year, title, used):
    base = f"{re.sub(r'[^a-z]', '', last.lower())}{year}"
    kws = key_words(title)
    for n in range(1, len(kws) + 1):
        k = base + ''.join(kws[:n])
        if k not in used:
            used.add(k)
            return k
    i = 2
    while f'{base}{kws[0]}{i}' in used:
        i += 1
    used.add(f'{base}{kws[0]}{i}')
    return f'{base}{kws[0]}{i}'


def end_dot(s):
    return s if s.endswith(('.', '?', '!')) else s + '.'


def gen_proceedings(p, authors, st, key):
    """프로시딩에 실린 학회 논문 (proceedings 필드가 있을 때): 프로시딩 제목·쪽·출판사·DOI로 인용한다.
    연도는 프로시딩 발행 연도(proceedings_year, 없으면 발표 연도)를 쓴다."""
    names = [authors[str(a)]['en'] for a in p['authors']]
    gl = [split_name(n) for n in names]
    y = p.get('proceedings_year') or p['year']
    proc = p['proceedings']
    pub = p.get('publisher', '')
    pg = (p.get('pages') or '').strip()
    doi = (p.get('doi') or '').strip()
    url = (p.get('url') or '').strip()
    eds = [split_name(e) for e in p.get('editors', [])]
    title = p['title']
    # 링크: 프로시딩 원문 주소(url)가 있으면 그것을, 없으면 DOI 를 쓴다 (arXiv DOI 는 사전 공개본이라 url 이 우선)
    link = url or (f'https://doi.org/{doi}' if doi else '')
    doi_url = f' {link}' if link else ''
    rng = '-' in pg
    ser, sv = p.get('series', ''), p.get('series_volume', '')
    ser_apa = f"{ser}, Vol. {sv}" if ser and sv else ser

    an = [f"{l}, {initials(g)}" for g, l in gl]
    apa_auth = an[0] if len(an) == 1 else ', '.join(an[:-1]) + ', & ' + an[-1]
    ed_apa = ''
    if eds:
        en = [f"{initials(g)} {l}" for g, l in eds]
        ed_apa = (en[0] if len(en) == 1 else f'{en[0]} & {en[1]}' if len(en) == 2 else ', '.join(en[:-1]) + ', & ' + en[-1]) + (' (Ed.), ' if len(en) == 1 else ' (Eds.), ')
    paren = ', '.join(x for x in [ser_apa, (f"{'pp.' if rng else 'p.'} {pg}" if pg else '')] if x)
    apa = f"{apa_auth} ({y}). {end_dot(st)} In {ed_apa}<em>{proc}</em>" + (f" ({paren})" if paren else '') + f". {end_dot(pub)}{doi_url}"

    first = f"{gl[0][1]}, {gl[0][0]}"
    rest = [f"{g} {l}" for g, l in gl[1:]]
    chi_auth = first if not rest else (f"{first}, and {rest[0]}" if len(rest) == 1 else f"{first}, " + ', '.join(rest[:-1]) + f", and {rest[-1]}")
    mla_auth = f"{first}, et al" if len(gl) >= 3 else chi_auth
    qt = title if title.endswith(('?', '!')) else title + '.'
    ed_full = [f"{g} {l}" for g, l in eds]
    ed_list = '' if not ed_full else ed_full[0] if len(ed_full) == 1 else ' and '.join(ed_full) if len(ed_full) == 2 else ', '.join(ed_full[:-1]) + ', and ' + ed_full[-1]
    mla_eds = (f"edited by {ed_list}, " if len(ed_full) < 3 else f"edited by {ed_full[0]} et al., ") if eds else ''
    mla = f"{end_dot(mla_auth)} \"{qt}\" <em>{proc}</em>, " + mla_eds + (f"{ser} {sv}, " if ser else '') + f"{pub}, {y}" + (f", {'pp.' if rng else 'p.'} {pg}" if pg else '') + '.' + (f" {link}." if link else '')
    chicago = f"{end_dot(chi_auth)} \"{qt}\" In <em>{proc}</em>" + (f", edited by {ed_list}" if eds else '') + (f", {pg}" if pg else '') + (f". {ser} {sv}" if ser else '') + f". {pub}, {y}." + (f" {link}." if link else '')

    hn = [f"{l}, {initials(g, sep='.')}" for g, l in gl]
    hv_auth = hn[0] if len(hn) == 1 else ', '.join(hn[:-1]) + ' & ' + hn[-1]
    he = [f"{l}, {initials(g, sep='.')}" for g, l in eds]
    hv_ed = ((he[0] if len(he) == 1 else ', '.join(he[:-1]) + ' & ' + he[-1]) + (' (ed.) ' if len(he) == 1 else ' (eds.) ')) if eds else ''
    harvard = f"{hv_auth} ({y}) '{st}', in {hv_ed}<em>{proc}</em>" + (f" ({ser}, {sv})" if ser else '') + f". {pub}" + (f", {'pp.' if rng else 'p.'} {pg}" if pg else '') + f".{doi_url}"

    van_auth = ', '.join(f"{l} {van_initials(g)}" for g, l in gl)
    van_ed = (', '.join(f"{l} {van_initials(g)}" for g, l in eds) + ', editors. ') if eds else ''
    vancouver = f"{van_auth}. {end_dot(st)} In: {van_ed}{proc}. {pub}; {y}." + (f" p. {pg}." if pg else '') + (f" ({ser}; vol. {sv})." if ser else '') + (f" Available from: {url}" if url else (f" doi:{doi}" if doi else ''))

    lines = [f"  title = {{{{{title}}}}}", '  author = {' + ' and '.join(f"{l}, {initials(g)}" for g, l in gl) + '}',
             f"  booktitle = {{{proc}}}"]
    if eds:
        lines.append('  editor = {' + ' and '.join(f"{l}, {initials(g)}" for g, l in eds) + '}')
    if pg:
        lines.append(f"  pages = {{{pg.replace('-', '--')}}}")
    if ser:
        lines.append(f"  series = {{{ser}}}")
    if sv:
        lines.append(f"  volume = {{{sv}}}")
    if pub:
        lines.append(f"  publisher = {{{pub}}}")
    lines.append(f"  year = {{{y}}}")
    if url:
        lines.append(f"  url = {{{url}}}")
    elif doi:
        lines.append(f"  doi = {{{doi}}}")
    bibtex = '@inproceedings{' + key + ',\n' + ',\n'.join(lines) + ',\n}'
    return dict(apa=apa, mla=mla, chicago=chicago, harvard=harvard, vancouver=vancouver, bibtex=bibtex)


def gen(p, authors, sentence_title, key=None):
    names = [authors[str(a)]['en'] for a in p['authors']]
    gl = [split_name(n) for n in names]
    y, m, d = (int(x) for x in p['published_date'].split('-'))
    venue = p['venue']
    vp = venue_plain(venue)
    title = p['title']
    st = sentence_title
    kind = 'Poster presentation' if p.get('presentation_type') == 'poster' else 'Paper presentation'

    apa_names = [f"{l}, {initials(g)}" for g, l in gl]
    apa_auth = apa_names[0] if len(apa_names) == 1 else ', '.join(apa_names[:-1]) + ', & ' + apa_names[-1]
    apa = f"{apa_auth} ({y}, {MONTHS[m-1]} {d}). {st} [{kind}]. {end_dot(vp)}"

    # MLA: First author inverted; 2 authors "A, and B"; 3+ "A, et al." is MLA9, but site uses full list
    first = f"{gl[0][1]}, {gl[0][0]}"
    rest = [f"{g} {l}" for g, l in gl[1:]]
    if not rest:
        mla_auth = first
    elif len(rest) == 1:
        mla_auth = f"{first}, and {rest[0]}"
    else:
        mla_auth = f"{first}, " + ', '.join(rest[:-1]) + f", and {rest[-1]}"
    chi_auth = mla_auth
    if len(gl) >= 3:
        mla_auth = f"{first}, et al"
    qt = title if title.endswith(('?', '!')) else title + '.'
    pres = 'Poster' if kind.startswith('Poster') else 'Paper'
    mla = f"{end_dot(mla_auth)} \"{qt}\" {vp}, {d} {MLA_MON[m-1]} {y}."
    chicago = f"{end_dot(chi_auth)} \"{qt}\" {pres} presented at the {vp}, {MONTHS[m-1]} {d}, {y}."

    hv_names = [f"{l}, {initials(g, sep='.')}" for g, l in gl]
    hv_auth = hv_names[0] if len(hv_names) == 1 else ', '.join(hv_names[:-1]) + ' & ' + hv_names[-1]
    harvard = f"{hv_auth} ({y}) '{st}', {pres.lower()} presented at the {vp}, {d} {MONTHS[m-1]}."

    van_auth = ', '.join(f"{l} {van_initials(g)}" for g, l in gl)
    vancouver = f"{van_auth}. {end_dot(st)} {pres} presented at: {vp}; {y} {VAN_MON[m-1]} {d}."

    bib_auth = ' and '.join(f"{l}, {initials(g)}" for g, l in gl)
    key_word = re.sub(r'[^a-z]', '', title.split()[0].lower()) or 'paper'
    bibkey = f"{re.sub(r'[^a-z]', '', gl[0][1].lower())}{y}{key_word}"
    bibkey = key or bibkey
    bibtex = ("@inproceedings{" + bibkey + ",\n"
              f"  title = {{{{{title}}}}},\n"
              f"  author = {{{bib_auth}}},\n"
              f"  booktitle = {{{venue}}},\n"
              f"  year = {{{y}}},\n}}")

    ko_names = ', '.join(authors[str(a)]['ko'] or authors[str(a)]['en'] for a in p['authors'])
    ko_title = p.get('title_ko') or title
    vko = p.get('venue_ko') or venue
    korean = f"{ko_names}. ({y}). {end_dot(ko_title)} {vko} 발표논문."
    out = dict(apa=apa, mla=mla, chicago=chicago, harvard=harvard, vancouver=vancouver, korean=korean, bibtex=bibtex)
    if p.get('language') != 'Korean' and not p.get('venue_ko'):
        out.pop('korean')
    return out


PROPER = {
    'korea', 'korean', "korea's", 'koreans', 'bitcoin', "bitcoin's", 'seoul', "seoul's", 'asia', 'asian', 'bayesian',
    'granger', 'kalman', "langton's", 'hangul', 'jamo', 'feldstein', 'horioka', 'kuznets', 'markov', 'gaussian',
    'kimchi', 'english', 'v-league', 'league', 'ethereum', 'shapley', 'pearson', 'spearman', 'kendall', 'monte',
    'carlo', 'hawkes', 'wasserstein', 'shannon', 'fourier', 'garch', 'china', 'chinese', 'japan', 'japanese', 'us',
    'u.s.', 'europe', 'european', 'america', 'american', 'covid-19', 'kospi', 'kosdaq', 'nasdaq', 'dow', 'jones',
    'g20', 'oecd', 'brics', 'south', 'north', 'republic', 'rényi', 'hilbert', 'gramian', 'germany', 'german', 'jensen', 'sharpe', 'black-litterman', 'tetris', 'dongjak-gu', 'dongjak', "seoul’s", 'baltic', 'oceanian', "gini's",
}
SMALL_AFTER_COLON = True


def _case_word(w, first):
    if not w:
        return w
    core = re.sub(r"^[\"'(\[]+|[\"'),.;:?!\]]+$", '', w)
    if first:
        parts = re.split(r'([-\u2011\u2013])', w)
        out = [parts[0]]
        for i, x in enumerate(parts[1:], start=1):
            out.append(x if i % 2 == 1 else _case_word(x, False))
        return ''.join(out)
    if core.lower() in PROPER:
        return w
    parts = re.split(r'([-\u2011\u2013])', w)
    if len(parts) == 1 and (sum(ch.isupper() for ch in core) >= 2 or any(ch.isdigit() for ch in core)):
        return w
    out = []
    for i, part in enumerate(parts):
        if i % 2 == 1:
            out.append(part)
            continue
        c = re.sub(r"^[\"'(\[]+|[\"'),.;:?!\]]+$", '', part)
        keep = (c.lower() in PROPER or sum(ch.isupper() for ch in c) >= 2 or any(ch.isdigit() for ch in c)
                or (len(c) == 1 and c.isupper() and (i > 0 or c == 'K')))  # K-콘텐츠/K-Means 등 'K-'는 유지
        out.append(part if keep else part.lower())
    return ''.join(out)


# 고유명사구: 문장형 표기(APA 등)에서도 원래 대소문자를 그대로 둔다
PROPER_PHRASES = [
    'Korea National Health and Nutrition Examination Survey',
    'National Survey of Tax and Benefit',
    'All Random All Mid',
    'League of Legends',
    'Technology, Entertainment, Design',
    'Adaptive Markets Hypothesis',
]


def sentence_case(title):
    keep = {}
    for k, ph in enumerate(PROPER_PHRASES):
        if ph in title:
            token = f'\u0001{k}\u0001'
            keep[token] = ph
            title = title.replace(ph, token.replace(' ', ''))
    words = title.split(' ')
    out = []
    first = True
    for w in words:
        out.append(w if '\u0001' in w else _case_word(w, first))
        first = w.endswith((':', '?', '!')) or w in ('–', '—')
    res = ' '.join(out)
    for token, ph in keep.items():
        res = res.replace(token, ph)
    return res


def existing_sentence_title(p):
    c = p.get('citations') or {}
    m = re.search(r'\(\d{4}, [A-Z][a-z]+ \d+\)\. (.*?) \[(?:Paper|Poster) presentation\]', c.get('apa', ''))
    if m and m.group(1).rstrip('.').lower() == p['title'].lower():
        # 고유명사구가 들어간 제목은 기존 표기를 쓰지 않고 다시 만든다 (대소문자 보정)
        if any(ph in p['title'] for ph in PROPER_PHRASES):
            return None
        return m.group(1).rstrip('.')
    return None


def main():
    args = sys.argv[1:]
    pubs = json.loads(PUBS.read_text(encoding='utf-8'))
    authors = json.loads(AUTH.read_text(encoding='utf-8'))
    used = set()
    changed = 0
    for p in pubs:
        if p.get('type') != 'conference':
            continue
        st = existing_sentence_title(p) or sentence_case(p['title'])
        last = split_name(authors[str(p['authors'][0])]['en'])[1]
        key = make_key(last, p['year'], p['title'], used)
        # 기본 인용문은 발표 기준. 프로시딩에 실렸으면 프로시딩 인용문을 citations_proceedings 에 따로 둔다.
        new = gen(p, authors, st, key)
        if p.get('citations') != new:
            changed += 1
            p['citations'] = new
        if p.get('proceedings'):
            newp = gen_proceedings(p, authors, st, key)
            if p.get('citations_proceedings') != newp:
                changed += 1
                p['citations_proceedings'] = newp
        elif 'citations_proceedings' in p:
            changed += 1
            del p['citations_proceedings']
    print(f'conference citations changed: {changed}')
    if '--write' in args:
        PUBS.write_text(json.dumps(pubs, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    if '--check' in args and changed:
        sys.exit(1)


if __name__ == '__main__':
    main()
