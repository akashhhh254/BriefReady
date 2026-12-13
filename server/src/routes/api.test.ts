import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { SAMPLE_INPUT } from '../test/fixtures.js';

const app = createApp();

describe('BriefReady API', () => {
  it('reports health and safe configuration', async () => {
    const health = await request(app).get('/api/health').expect(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.ai.mode).toBe('rules');
    expect(health.body.ai.provider).toBe('rules');

    const config = await request(app).get('/api/config').expect(200);
    expect(config.body.appName).toBe('BriefReady');
    expect(config.body.maxInputChars).toBeGreaterThan(0);
    expect(config.body.disclosure).toMatch(/rule-based/i);
    const serialized = JSON.stringify(config.body);
    expect(serialized).not.toMatch(/apiKey|AI_API_KEY|sk-/);
  });

  it('analyzes the reference request with real classified output', async () => {
    const response = await request(app)
      .post('/api/analyze')
      .send({ input: SAMPLE_INPUT })
      .expect(200);

    expect(response.body.meta.mode).toBe('rules');
    expect(response.body.meta.disclaimer).toMatch(/rule-based/i);
    expect(response.body.validation.counts.confirmed).toBeGreaterThanOrEqual(2);
    expect(response.body.validation.counts.unclear).toBeGreaterThanOrEqual(4);
    expect(response.body.validation.counts.missing).toBeGreaterThanOrEqual(4);
    expect(response.body.analysis.projectTitle).toMatch(/E-commerce Website/i);

    const confirmed = response.body.analysis.requirements.filter(
      (requirement: { category: string }) => requirement.category === 'confirmed',
    );
    for (const requirement of confirmed) {
      expect(requirement.evidenceStatus).toBe('verified');
    }
  });

  it('rejects empty input with a validation error', async () => {
    const response = await request(app)
      .post('/api/analyze')
      .send({ input: '   ' })
      .expect(400);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].message).toMatch(/project request/i);
  });

  it('rejects input over the documented limit without silently truncating it', async () => {
    const response = await request(app)
      .post('/api/analyze')
      .send({ input: 'a'.repeat(50_001) })
      .expect(400);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].message).toMatch(/maximum is 50,000/i);
  });

  it('rejects malformed JSON safely', async () => {
    const response = await request(app)
      .post('/api/analyze')
      .set('Content-Type', 'application/json')
      .send('{"input":')
      .expect(400);

    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects invented evidence through /api/validate', async () => {
    const analysisResponse = await request(app)
      .post('/api/analyze')
      .send({ input: SAMPLE_INPUT })
      .expect(200);

    const analysis = analysisResponse.body.analysis;
    const target = analysis.requirements.find(
      (requirement: { category: string }) => requirement.category === 'confirmed',
    );
    expect(target).toBeDefined();
    target.evidence = 'This quotation was invented and is not in the original request.';

    const response = await request(app)
      .post('/api/validate')
      .send({ input: SAMPLE_INPUT, analysis })
      .expect(200);

    const validatedTarget = response.body.analysis.requirements.find(
      (requirement: { id: string }) => requirement.id === target.id,
    );
    expect(validatedTarget.category).toBe('unclear');
    expect(validatedTarget.evidence).toBeNull();
    expect(validatedTarget.evidenceStatus).toBe('unverified');
    expect(response.body.validation.warnings.join(' ')).toMatch(/invented evidence/i);
  });

  it('rejects an invalid analysis structure with a validation error', async () => {
    const analysisResponse = await request(app)
      .post('/api/analyze')
      .send({ input: SAMPLE_INPUT })
      .expect(200);
    const analysis = analysisResponse.body.analysis;
    analysis.requirements[0].category = 'assumed';

    const response = await request(app)
      .post('/api/validate')
      .send({ input: SAMPLE_INPUT, analysis })
      .expect(400);

    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('allows same-origin browser POSTs behind a shared public host', async () => {
    const response = await request(app)
      .post('/api/analyze')
      .set('Origin', 'https://briefready.example.com')
      .set('Host', 'briefready.example.com')
      .send({ input: SAMPLE_INPUT })
      .expect(200);

    expect(response.headers['access-control-allow-origin']).toBe('https://briefready.example.com');
  });

  it('rejects browser calls from an unconfigured cross-origin host', async () => {
    const response = await request(app)
      .post('/api/analyze')
      .set('Origin', 'https://evil.example.com')
      .set('Host', 'briefready.example.com')
      .send({ input: SAMPLE_INPUT })
      .expect(403);

    expect(response.body.error.code).toBe('CORS_ORIGIN_DENIED');
  });

  it('returns a JSON 404 for unknown API routes', async () => {
    const response = await request(app).get('/api/does-not-exist').expect(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('sets a request id header on responses', async () => {
    const response = await request(app).get('/api/health').expect(200);
    expect(response.headers['x-request-id']).toBeTruthy();
  });
});
