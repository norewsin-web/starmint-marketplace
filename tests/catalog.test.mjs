import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog } from '../public/catalog.js';

const english = catalog('en');
const languages = new Set(['English', '日本語', '한국어', '简体中文']);

test('English is the default and fallback language', () => {
  assert.deepEqual(catalog(), english);
  assert.deepEqual(catalog('unknown'), english);
});

test('changing a returned example does not alter the next copy', () => {
  const talent = catalog().talents[0];
  talent.languages.pop();
  talent.skills.pop();
  talent.directions.pop();
  assert.deepEqual(catalog(), english);
});

for (const locale of ['en', 'ja', 'ko', 'zh-CN']) {
  test(locale + ' has complete labels and usable templates with stable identifiers', () => {
    const data = catalog(locale);
    const { projects, talents, directions, identities, skills, clientTypes } = data;
    for (const group of ['directions', 'skills', 'identities', 'clientTypes']) {
      assert.deepEqual(Object.keys(data[group]), Object.keys(english[group]));
      for (const [key, label] of Object.entries(data[group])) {
        assert.match(key, /^[a-z]{1,20}$/);
        assert.ok(label.trim());
      }
    }

    assert.equal(projects.length, 9);
    assert.deepEqual(
      projects.map((p) => p.category),
      Object.keys(directions),
    );
    assert.deepEqual(new Set(projects.map((p) => p.clientType)), new Set(Object.keys(clientTypes)));
    for (const [i, project] of projects.entries()) {
      const { title, description, acceptance } = project;
      const original = english.projects[i];
      assert.equal(project.id, 's' + (i + 1));
      assert.deepEqual(project, { ...original, title, description, acceptance });
      assert.ok(title.length >= 4 && title.length <= 80);
      assert.ok(description.length >= 10 && description.length <= 4000);
      assert.ok(acceptance.length >= 2 && acceptance.length <= 1500);
      assert.ok(Number.isInteger(project.budget) && project.budget > 0 && project.budget <= 10000000);
      assert.ok(Number.isInteger(project.days) && project.days > 0 && project.days <= 365);
      assert.equal(project.company, '');
      if (locale !== 'en') {
        assert.notEqual(title, original.title);
        assert.notEqual(description, original.description);
        assert.notEqual(acceptance, original.acceptance);
      }
    }

    assert.equal(talents.length, 6);
    assert.deepEqual(new Set(talents.flatMap((t) => t.languages)), languages);
    assert.deepEqual(new Set(talents.map((t) => t.identity)), new Set(Object.keys(identities)));
    assert.deepEqual(new Set(talents.flatMap((t) => t.skills)), new Set(Object.keys(skills)));
    assert.deepEqual(new Set(talents.flatMap((t) => t.directions)), new Set(Object.keys(directions)));
    for (const [i, talent] of talents.entries()) {
      const { id, bio, languages, portfolio, available } = talent;
      assert.equal(id, 's' + (i + 1));
      assert.deepEqual(talent, { ...english.talents[i], bio });
      assert.ok(bio.length >= 10 && bio.length <= 1500);
      assert.ok(languages.length > 0);
      assert.equal(new Set(languages).size, languages.length);
      assert.equal(portfolio, '');
      assert.equal(available, true);
      if (locale !== 'en') assert.notEqual(bio, english.talents[i].bio);
    }
  });
}
