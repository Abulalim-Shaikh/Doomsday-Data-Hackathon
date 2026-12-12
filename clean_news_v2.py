"""
Second-pass cleaning for the ISOT fake-news data.
Input : clean_news.csv      (columns: title, text, content, label)
Output: clean_news_v2.csv   (columns: title, text, content, label)
"""
import re
import unicodedata
import pandas as pd

df = pd.read_csv("clean_news.csv")
start_rows = len(df)
report = {}

# ---------------------------------------------------------------
# 1. Remove trailing footers / photo credits (Fake articles end with them)
# ---------------------------------------------------------------
FOOTER_MARKERS = re.compile(
    r"(?:Featur\w*\s+[Ii]mage|Featued\s+image|Images?\s+via|Photo\s+(?:by|via|credit)|"
    r"Screenshot|Screengrab|Getty\s+Images|Read\s+more|READ\s+MORE|Related:|"
    r"Share\s+this|21st\s+Century\s+Wire\s+says|SEE\s+ALSO)"
)

def cut_footer(t):
    # cut only if the marker sits in the last 400 characters (so we never cut real body text)
    cut_from = max(0, len(t) - 400)
    m = FOOTER_MARKERS.search(t, cut_from)
    if m:
        t = t[:m.start()]
    # trailing credit such as "... Twitter via Daily Caller"
    t = re.sub(r"\s+[Vv]ia\s+[^.!?]{0,80}$", "", t)
    return t.strip()

# ---------------------------------------------------------------
# 2. Wire-service leftovers (Reuters conventions, appear almost only in True)
# ---------------------------------------------------------------
def strip_wire_leftovers(t):
    t = re.sub(r"\((?:Editing|Reporting|Writing|Additional reporting|Compiled|Graphic)\b[^)]*\)", " ", t)
    t = re.sub(r"\((?:Refiles?|Refiled|Corrects?|Corrected|Updates?)\b[^)]*\)", " ", t)
    t = re.sub(r"(?i)\bthe news agency\b", " ", t)       # artefact of my first pass
    return t

# ---------------------------------------------------------------
# 3. Tweet-embed and byline fragments (mostly Fake)
# ---------------------------------------------------------------
def strip_embed_fragments(t):
    t = re.sub(r"\(\s*\)\s*(?:[A-Z][a-z]+ \d{1,2}, \d{4})?", " ", t)   # "( ) September 7, 2017"
    t = re.sub(r"^By\s+[A-Z][\w.'\-]+(?:\s+[A-Z][\w.'\-]+){0,3}(?=\s+[A-Z])", "", t.strip())  # leading byline
    return t

# ---------------------------------------------------------------
# 4. Typography: make both classes look identical at character level
# ---------------------------------------------------------------
def normalise_typography(t):
    t = t.replace("\u2026", ".")                          # ellipsis char
    t = re.sub(r"\.{2,}", ".", t)                         # "..." -> "."
    t = re.sub(r"[\u2014\u2013]", "-", t)                 # em/en dash -> hyphen
    t = re.sub(r"[\u2018\u2019\u201B'`\u00B4]", " ", t)   # every apostrophe -> space ("don't" -> "don t")
    t = re.sub(r"[\u201C\u201D\"]", " ", t)               # every double quote removed
    t = re.sub(r"\b([A-Z])\.([A-Z])\.", r"\1\2", t)       # U.S. -> US, U.K. -> UK
    t = re.sub(r"\b([A-Z])\.([A-Z])\.", r"\1\2", t)       # run twice for U.S.A.
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode("ascii")
    t = re.sub(r"\s+([.,;:!?])", r"\1", t)                # "word ." -> "word."
    return re.sub(r"\s+", " ", t).strip()

# ---------------------------------------------------------------
# 5. Title tags that are wire-service / site conventions
# ---------------------------------------------------------------
TITLE_TAGS = re.compile(r"^(?:FACTBOX|EXCLUSIVE|UPDATE\s*\d*|WATCH|VIDEO|JUST\s+IN)\s*[:\-]*\s*", re.I)

def clean_title(t):
    t = TITLE_TAGS.sub("", str(t).strip())
    t = re.sub(r"\(\s*\)", " ", t)          # "( )" left behind where "(Video)" etc. was removed
    return t

# photo credits / "read more" links that sit in the MIDDLE of the body, e.g. "Image via Twitter."
CAPTION = re.compile(
    r"(?:[Ff]eatur\w*\s+|[Ff]eatued\s+)?[Ii]mages?\s+(?:via|courtesy of|credit)\s+"
    r"[A-Z][\w&/\-]*(?:\s+[A-Z][\w&/\-]*){0,3}\.?"
    r"|Read\s+[Mm]ore:?\s+[A-Z][\w&/\-]*(?:\s+[A-Z][\w&/\-]*){0,4}\.?"
)

def clean_text(t):
    t = str(t)
    t = cut_footer(t)
    t = CAPTION.sub(" ", t)
    t = strip_wire_leftovers(t)
    t = strip_embed_fragments(t)
    return t

# ---------------------------------------------------------------
# Apply
# ---------------------------------------------------------------
df["title"] = df["title"].map(clean_title).map(strip_wire_leftovers).map(normalise_typography)
df["text"] = df["text"].map(clean_text).map(normalise_typography)
df["content"] = (df["title"] + ". " + df["text"]).str.strip()

# ---------------------------------------------------------------
# 6. Row filters (after cleaning, because cleaning changes the text)
# ---------------------------------------------------------------
n = len(df)
df = df[df["text"].str.split().str.len() >= 30]
report["too short after cleaning"] = n - len(df); n = len(df)

df = df.drop_duplicates(subset="content")
report["exact duplicates"] = n - len(df); n = len(df)

# near-duplicates: same first 200 characters of body text
key = df["text"].str.lower().str[:200]
conflict = df.groupby(key)["label"].nunique()
bad_keys = conflict[conflict > 1].index
df = df[~key.isin(bad_keys)]
report["near-duplicates with conflicting labels"] = n - len(df); n = len(df)

key = df["text"].str.lower().str[:200]
df = df[~key.duplicated(keep="first")]
report["near-duplicates (same first 200 chars)"] = n - len(df)

df = df.sample(frac=1, random_state=42).reset_index(drop=True)
df[["title", "text", "content", "label"]].to_csv("clean_news_v2.csv", index=False)

print("Rows in :", start_rows)
for k, v in report.items():
    print(f"Removed {v:6d}  {k}")
print("Rows out:", len(df), df["label"].value_counts().to_dict())
