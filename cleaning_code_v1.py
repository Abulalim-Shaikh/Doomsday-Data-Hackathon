import pandas as pd, re

# ---------- 1. Load and label ----------
fake = pd.read_csv("Fake.csv"); fake["label"] = 0
true = pd.read_csv("True.csv"); true["label"] = 1
df = pd.concat([fake, true], ignore_index=True)

# ---------- 2. Drop leaky columns ----------
df = df.drop(columns=["subject", "date"])

# ---------- 3. Strip source giveaways from the text ----------
def clean(t):
    t = str(t)
    # agency tag at the start, e.g. "WASHINGTON (Reuters) -"
    t = re.sub(r"^.{0,80}?\(Reuters\)\s*-?\s*", "", t)
    # remaining datelines, e.g. "WASHINGTON/TAMPA (Reuters) -", anywhere in the text
    t = re.sub(r"(?:[A-Z][A-Z.\-' ]{2,}(?:/[A-Z][A-Z.\-' ]{2,})*,?\s*(?:[A-Z][a-z.]+\s*)?)?\(Reuters\)\s*[-–—]?\s*", " ", t)
    # footer line and the plain word "Reuters"
    t = re.sub(r"Our Standards:?\s*The Thomson Reuters Trust Principles\.?", " ", t)
    t = t.replace("Thomson Reuters", "the news agency")
    t = re.sub(r"\bReuters\b", "the news agency", t)
    # links, handles, video markers
    t = re.sub(r"https?://\S+|pic\.twitter\.com/\S+|\bwww\.\S+", " ", t)
    t = re.sub(r"@\w+", " ", t)
    t = re.sub(r"\(Video\)|\bVIDEO\b|\bWATCH:?", " ", t)
    # tidy whitespace
    return re.sub(r"\s+", " ", t).strip()

df["title"] = df["title"].fillna("").map(clean)
df["text"]  = df["text"].map(clean)
df["content"] = (df["title"] + ". " + df["text"]).str.strip()

# ---------- 4. Remove bad rows ----------
n = len(df)
conflict = df.groupby("content")["label"].nunique()
df = df[~df["content"].isin(conflict[conflict > 1].index)]
print("Contradictory removed:", n - len(df)); n = len(df)

df = df.drop_duplicates(subset="content")
print("Duplicates removed:", n - len(df)); n = len(df)

df = df[df["text"].str.split().str.len() >= 30]
print("Short/empty removed:", n - len(df))

# ---------- 5. Verify and save ----------
print(df.shape, df["label"].value_counts().to_dict())
for name, pat in {"Reuters": r"Reuters", "url": r"https?://",
                  "handle": r"@\w+", "video": r"\(Video\)|\bVIDEO\b"}.items():
    print(name, df["content"].str.contains(pat).groupby(df["label"]).sum().to_dict())

df = df.sample(frac=1, random_state=42).reset_index(drop=True)   # shuffle
df[["title", "text", "content", "label"]].to_csv("clean_news.csv", index=False)