const fs = require('fs');
const { pipeline } = require('stream/promises');
const { GetObjectCommand } = require('@aws-sdk/client-s3');
const { backOff } = require('exponential-backoff');

const MAX_DEPTH = 10;
const WAITED_DEPTH = 2;
const BACKOFF_OPTIONS = { numOfAttempts: 3, startingDelay: 5000 };

async function s3Download(s3, key, bucket) {
  const destPath = 'baseClover.xml';
  const params = { Bucket: bucket, Key: key };
  const command = new GetObjectCommand(params);
  const response = await s3.send(command);
  await pipeline(response.Body, fs.createWriteStream(destPath));
  return destPath;
}

async function findBaseCloverFile({
  sha,
  download,
  getParentSha,
  depth = 0,
}) {
  if (!sha || depth >= MAX_DEPTH) {
    throw new Error(`No base coverage in the ${MAX_DEPTH} commits up to the base commit`);
  }
  try {
    return depth < WAITED_DEPTH
      ? await backOff(() => download(sha), BACKOFF_OPTIONS)
      : await download(sha);
  } catch (error) {
    console.warn(`No coverage for ${sha}`, error.message);
  }
  return findBaseCloverFile({
    sha: await getParentSha(sha),
    download,
    getParentSha,
    depth: depth + 1,
  });
}

module.exports = {
  s3Download,
  findBaseCloverFile,
};
