const fs = require('fs');
const { Readable } = require('stream');
const { backOff } = require('exponential-backoff');
const { s3Download, findBaseCloverFile } = require('../src/base');

jest.mock('exponential-backoff', () => ({
  backOff: jest.fn((request) => request()),
}));

const CLOVER = '<coverage/>';

const missing = () => Promise.reject(new Error('NoSuchKey'));

const history = (shas) => jest.fn(async (sha) => shas[shas.indexOf(sha) + 1]);

describe('s3Download', () => {
  const removeBaseClover = () => fs.rmSync('baseClover.xml', { force: true });

  beforeEach(removeBaseClover);
  afterEach(removeBaseClover);

  it('returns after the whole file is written', async () => {
    expect.hasAssertions();

    const Body = new Readable({
      read() {
        setTimeout(() => {
          this.push(CLOVER);
          this.push(null);
        }, 10);
      },
    });
    const s3 = { send: async () => ({ Body }) };

    const destPath = await s3Download(s3, 'key', 'bucket');

    expect(fs.readFileSync(destPath, 'utf-8')).toStrictEqual(CLOVER);
  });
});

describe('findBaseCloverFile', () => {
  beforeEach(() => {
    backOff.mockClear();
  });

  it('uses the base commit when it has coverage', async () => {
    expect.hasAssertions();

    const download = jest.fn(async (sha) => `${sha}.xml`);
    const getParentSha = history(['base', 'parent']);

    await expect(findBaseCloverFile({ sha: 'base', download, getParentSha })).resolves.toStrictEqual('base.xml');
    expect(getParentSha).not.toHaveBeenCalled();
  });

  it('uses the nearest ancestor with coverage', async () => {
    expect.hasAssertions();

    const download = jest.fn((sha) => (sha === 'grandparent' ? Promise.resolve('grandparent.xml') : missing()));
    const getParentSha = history(['base', 'parent', 'grandparent']);

    await expect(findBaseCloverFile({ sha: 'base', download, getParentSha })).resolves.toStrictEqual('grandparent.xml');
    expect(download.mock.calls.map(([sha]) => sha)).toStrictEqual(['base', 'parent', 'grandparent']);
  });

  it('waits only for the base commit and its parent', async () => {
    expect.hasAssertions();

    const download = jest.fn((sha) => (sha === 'c3' ? Promise.resolve('c3.xml') : missing()));
    const getParentSha = history(['c0', 'c1', 'c2', 'c3']);

    await findBaseCloverFile({ sha: 'c0', download, getParentSha });

    expect(backOff).toHaveBeenCalledTimes(2);
  });

  it('fails when no commit of the first 10 has coverage', async () => {
    expect.hasAssertions();

    const download = jest.fn(missing);
    const getParentSha = jest.fn(async (sha) => `${sha}^`);

    await expect(findBaseCloverFile({ sha: 'base', download, getParentSha })).rejects.toThrow('No base coverage');
    expect(download).toHaveBeenCalledTimes(10);
  });

  it('fails when the history ends', async () => {
    expect.hasAssertions();

    const download = jest.fn(missing);
    const getParentSha = history(['base', 'root']);

    await expect(findBaseCloverFile({ sha: 'base', download, getParentSha })).rejects.toThrow('No base coverage');
    expect(download).toHaveBeenCalledTimes(2);
  });
});
