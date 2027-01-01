import assert from 'node:assert/strict';
import test from 'node:test';
import { remapScroll, sectionScrollDuration, sectionTarget } from '../src/engine/sectionNavigation.js';

test('rotation keeps the current section and leaves an unfinished launch alone', () => {
  const portrait = [5200, 7000, 8500, 9500];
  const landscape = [3400, 5000, 5800, 6500];
  assert.equal(remapScroll(2700, portrait, landscape), null);
  assert.equal(remapScroll(5200, portrait, landscape), 3400);
  assert.equal(remapScroll(8500, portrait, landscape), 5800);
  assert.equal(remapScroll(5400, landscape, portrait), 7750);
});

test('navbar destinations use document positions regardless of origin or nested offset parents', t => {
  const tracks = {
    aboutTrack: [10600, 4600],
    deptTrack: [14780, 4600],
    projectsTrack: [18380, 2700],
    legacyTrack: [20080, 4500],
    teamTrack: [23580, 1480],
    siteFooter: [25060, 1300],
  };
  const viewport = {
    innerWidth: 1440, innerHeight: 1000, scrollY: 0,
    matchMedia: () => ({ matches: viewport.innerWidth > 1024 && viewport.innerHeight > 640 }),
  };
  globalThis.window = viewport;
  globalThis.document = {
    getElementById(id) {
      const box = tracks[id];
      if (!box) return null;
      return {
        offsetTop: 0,
        getBoundingClientRect: () => ({ top: box[0] - viewport.scrollY, height: box[1] }),
      };
    },
  };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  for (const y of [0, 9200, 15000, 23580]) {
    viewport.scrollY = y;
    assert.equal(sectionTarget('#introTrack', 9200), 9200);
    assert.equal(sectionTarget('#aboutSection', 9200), 12040);
    assert.equal(sectionTarget('#departmentsSection', 9200), 14796);
    assert.equal(sectionTarget('#projectsSection', 9200), 18560);
    assert.equal(sectionTarget('#legacySection', 9200), 20260);
    assert.equal(sectionTarget('#teamSection', 9200), 23580);
    assert.equal(sectionTarget('#unknown', 9200), null);
  }
  const links = ['#introTrack', '#aboutSection', '#departmentsSection', '#projectsSection', '#legacySection', '#teamSection', '#siteFooter'];
  for (const [from, source] of links.entries()) {
    viewport.scrollY = sectionTarget(source, 9200);
    for (const [to, target] of links.entries()) {
      const seconds = sectionScrollDuration(target, sectionTarget(target, 9200));
      const shouldScroll = Math.abs(from - to) === 1 && target !== '#teamSection';
      if (shouldScroll) assert.ok(seconds > 1 && seconds <= 2, `${source} → ${target}`);
      else assert.equal(seconds, 0, `${source} → ${target}`);
    }
  }
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1024, 1366], [1280, 600]]) {
    viewport.innerWidth = width;
    viewport.innerHeight = height;
    assert.equal(sectionTarget('#departmentsSection', 9200), 14780);
    assert.equal(sectionTarget('#projectsSection', 9200), 18380);
    assert.equal(sectionTarget('#legacySection', 9200), 20080);
    assert.equal(sectionTarget('#teamSection', 9200), 23580);
    viewport.scrollY = 20080;
    assert.equal(sectionScrollDuration('#teamSection', 23580), 0);
    assert.ok(sectionScrollDuration('#projectsSection', 18380) > 1);
  }
});
