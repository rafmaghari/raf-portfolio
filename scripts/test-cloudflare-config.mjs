import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';

const configFile = 'wrangler.jsonc';

function readWranglerConfig() {
  const source = readFileSync(new URL(`../${configFile}`, import.meta.url), 'utf8');
  const { config, error } = ts.parseConfigFileTextToJson(configFile, source);
  assert.ok(!error, error && ts.flattenDiagnosticMessageText(error.messageText, '\n'));
  return config;
}

test('OpenNext targets the existing Worker and binds its self-reference to that Worker', () => {
  const { name, services } = readWranglerConfig();
  assert.equal(name, 'raf-portfolio');
  assert.equal(services?.find(({ binding }) => binding === 'WORKER_SELF_REFERENCE')?.service, name);
});

test('Workers Builds runs OpenNext in the build phase and does not rebuild at deploy time', () => {
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(scripts.build, 'opennextjs-cloudflare build');
  assert.equal(scripts['build:next'], 'next build');
  assert.equal(scripts.deploy, 'opennextjs-cloudflare deploy');
});

test('Workers Builds previews expose the OpenNext IMAGES binding', () => {
  const { previews } = readWranglerConfig();
  assert.equal(previews?.images?.binding, 'IMAGES');
});

test('Wrangler routes both portfolio hostnames to the Worker as custom domains', () => {
  const { routes } = readWranglerConfig();
  const customDomains = routes?.filter(({ custom_domain }) => custom_domain === true)
    .map(({ pattern }) => pattern);
  assert.ok(customDomains?.includes('rafmaghari.com'));
  assert.ok(customDomains?.includes('www.rafmaghari.com'));
});
