"""Read RSL and the Pages archive with the standard library (task 0042)."""

from pathlib import Path
import json
import re
import subprocess
import sys
import tarfile
import tempfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
NS = {"r": "https://rslstandard.org/rsl"}
AI = {"ai-train", "ai-index", "ai-input"}
# Previewing a shared link and fetching a feed are automated uses outside RSL's search vocabulary.
# These labels describe client activities; only "all" encompasses them in a usage allowlist.
ORDINARY = {"search", "social preview", "feed reader"}
POLICY = ".well-known/tdmrep.json"


def matches(scope, path):
    pattern = ".*".join(re.escape(piece) for piece in scope.removesuffix("$").split("*"))
    return re.match(pattern + ("$" if scope.endswith("$") else ""), path)


def usage(license_element, element):
    values = license_element.findall(f"r:{element}[@type='usage']", NS)
    assert len(values) <= 1, f"duplicate {element} with type=usage"
    if not values:
        return None
    tokens = set(values[0].text.split())
    assert tokens <= AI | {"all", "ai-all", "search"}, f"unsupported RSL usage: {tokens}"
    if "ai-all" in tokens or "all" in tokens:
        tokens.update(AI)
    if "all" in tokens:
        tokens.update(ORDINARY)
    return tokens


def rsl(site):
    root = ET.parse(site / "license.xml").getroot()
    assert root.tag == "{https://rslstandard.org/rsl}rsl", root.tag
    scopes = []
    for content in root.findall("r:content", NS):
        path = content.attrib["url"]
        licenses = content.findall("r:license", NS)
        assert path.startswith("/") and licenses, path
        scopes.append((path, licenses))
    cases = json.load(sys.stdin)
    for category, urls in cases.items():
        expected = ORDINARY if category == "owner" else AI | ORDINARY
        for url in urls:
            applicable = [(scope, licenses) for scope, licenses in scopes if matches(scope, url)]
            longest = max((len(scope) for scope, _ in applicable), default=0)
            allowed = AI | ORDINARY
            for scope, licenses in applicable:
                if len(scope) != longest:
                    continue
                for license_element in licenses:
                    permits = usage(license_element, "permits")
                    if permits is not None:
                        allowed &= permits
                    allowed -= usage(license_element, "prohibits") or set()
            assert allowed == expected, f"{url} RSL usage: {allowed}, expected {expected}"


def archive(site):
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        artifact = tmp / "artifact.tar"
        command = [sys.executable, str(ROOT / "tools/package-pages.py")]
        subprocess.run(command + [str(site), str(artifact)], check=True)
        with tarfile.open(artifact, "r:") as tar:
            files = {}
            for member in tar:
                name = member.name.removeprefix("./")
                assert member.isdir() or member.isfile(), name
                if any(part.startswith(".") for part in Path(name).parts):
                    assert name in {".well-known", POLICY}, name
                if member.isfile():
                    assert name not in files, name
                    files[name] = member
            assert set(files) == {f.relative_to(site).as_posix() for f in site.rglob("*") if f.is_file()}
            assert tar.extractfile(files[POLICY]).read() == (site / POLICY).read_bytes()

        sample = tmp / "sample"
        policy = sample / POLICY
        policy.parent.mkdir(parents=True)
        policy.write_bytes((site / POLICY).read_bytes())
        unexpected = policy.parent / ".private"
        unexpected.touch()
        for reason in ["unexpected hidden file", "missing policy"]:
            result = subprocess.run(command + [str(sample), str(tmp / "invalid.tar")],
                                    capture_output=True, text=True)
            assert result.returncode and not (tmp / "invalid.tar").exists(), reason
            if unexpected.exists():
                unexpected.unlink()
                policy.unlink()


if __name__ == "__main__":
    {"rsl": rsl, "archive": archive}[sys.argv[1]](Path(sys.argv[2]))
