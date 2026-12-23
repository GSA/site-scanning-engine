import { mock, MockProxy } from 'jest-mock-extended';
import { Browser, Page } from 'puppeteer';
import { Test, TestingModule } from '@nestjs/testing';

import { PROCESSING_TIMEOUT_MESSAGE } from 'entities/scan-status';

import { BrowserService } from './browser.service';
import { PuppeteerPool } from './puppeteer-pool';
import { PUPPETEER_TOKEN } from './puppeteer.service';

describe('BrowserService', () => {
  let service: BrowserService;
  let mockBrowser: MockProxy<Browser>;
  let mockPage: MockProxy<Page>;
  let mockPuppeteerPool: PuppeteerPool;
  const finalUrl = 'https://18f.gsa.gov';

  beforeEach(async () => {
    mockBrowser = mock<Browser>();
    mockPage = mock<Page>();
    mockPuppeteerPool = mock<PuppeteerPool>({
      clear: jest.fn(),
      drain: jest.fn(async () => {}),
    });

    mockPage.url.calledWith().mockReturnValue(finalUrl);
    mockBrowser.newPage.calledWith().mockResolvedValue(mockPage);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BrowserService,
        {
          provide: PUPPETEER_TOKEN,
          useValue: mockPuppeteerPool,
        },
      ],
    }).compile();

    service = module.get<BrowserService>(BrowserService);

    jest.useFakeTimers();
    jest.spyOn(global, 'setTimeout');
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should close the page after scanning', async () => {
    mockBrowser.newPage.calledWith().mockResolvedValue(mockPage);
    await service.processPage(mockBrowser, async (page) => {
      expect(page).toEqual(mockPage);
    });
    expect(mockPage.close).toHaveBeenCalled();
  });

  it('should clear the processing timeout when the handler resolves', async () => {
    await service.processPage(mockBrowser, async () => 'result');
    await jest.advanceTimersByTimeAsync(0);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('should clear the processing timeout when the handler rejects', async () => {
    await expect(
      service.processPage(mockBrowser, async () => {
        throw new Error('scan failed');
      }),
    ).rejects.toThrow('scan failed');
    await jest.advanceTimersByTimeAsync(0);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('should reject when the handler takes longer than the timeout', async () => {
    const result = service.processPage(
      mockBrowser,
      () => new Promise(() => {}),
    );
    const assertion = expect(result).rejects.toThrow(
      PROCESSING_TIMEOUT_MESSAGE,
    );
    await jest.advanceTimersByTimeAsync(120000);
    await assertion;
  });

  it('closes the browser onModuleDestroy lifecycle event', async () => {
    await service.onModuleDestroy();
    expect(mockPuppeteerPool.drain).toHaveBeenCalled();
    expect(mockPuppeteerPool.clear).toHaveBeenCalled();
  });
});
