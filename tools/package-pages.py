"""Create and check the public Pages tar before upload (task 0042)."""

import sys
import tarfile
import tempfile
from pathlib import Path


POLICY = ".well-known/tdmrep.json"


def check_member(member):
    name = member.name.removeprefix("./")
    if not (member.isdir() or member.isreg()):
        raise ValueError(f"Only files and directories may be published: {name!r}")
    if name in (".", ".well-known") and member.isdir():
        return member
    if name == POLICY and member.isreg():
        return member
    if any(part.startswith(".") for part in name.split("/")):
        raise ValueError(f"Unexpected hidden Pages path: {name!r}")
    return member


def package(site, output):
    if site.is_symlink() or not site.is_dir():
        raise ValueError("Pages input must be a directory, not a symlink")
    if output.resolve().is_relative_to(site.resolve()):
        raise ValueError("Keep the Pages artifact outside the public build")

    with tempfile.TemporaryDirectory(dir=output.parent) as staging:
        archive = Path(staging) / "artifact.tar"
        with tarfile.open(archive, "w", dereference=False) as writer:
            writer.add(site, arcname=".", filter=check_member)

        # Check the serialized members before handing this exact file to the uploader.
        with tarfile.open(archive, "r:") as reader:
            found_policy = False
            for member in reader:
                check_member(member)
                if member.name.removeprefix("./") == POLICY:
                    found_policy = True
            if not found_policy:
                raise ValueError(f"Missing required Pages file: {POLICY}")
        archive.replace(output)


if __name__ == "__main__":
    try:
        package(Path(sys.argv[1]), Path(sys.argv[2]))
    except (OSError, ValueError, tarfile.TarError) as error:
        sys.exit(f"Pages packaging failed: {error}")
