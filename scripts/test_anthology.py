import json
import tempfile
import unittest
from pathlib import Path
from scripts.update_indexes import update_indexes
from serve import validate

class AnthologyTests(unittest.TestCase):
    def test_indexes(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            folder=root/"content"/"books"; folder.mkdir(parents=True)
            (folder/"new-book.json").write_text(json.dumps({"title":"A sample book"}))
            (folder/"broken.json").write_text("{")
            self.assertEqual(update_indexes(root)["books"],1)
            self.assertEqual(json.loads((folder/"index.json").read_text()),["new-book.json"])
            self.assertEqual(json.loads((root/"content"/"music"/"index.json").read_text()),[])
    def test_valid_entry(self):
        e=validate({"id":"new-album","category":"music","title":"Sample","date":"2027-01-01","year":2027,"rating":4,"color":"#17616d"})
        self.assertEqual(e["rating"],4)
        self.assertEqual(e["category"],"music")
    def test_invalid_inputs(self):
        good={"id":"safe","category":"books","title":"Sample","date":"2027-01-01"}
        for bad in [{"id":"../escape"},{"id":"index"},{"category":"elsewhere"},{"rating":6},{"year":True},{"date":"not-a-date"},{"cover":"javascript:alert(1)"}]:
            with self.subTest(bad=bad), self.assertRaises(ValueError): validate({**good,**bad})

if __name__=="__main__": unittest.main()
