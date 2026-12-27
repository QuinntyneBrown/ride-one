import { type Locator, type Page, expect } from '@playwright/test';

/** Fix Connection at `/connect/fix` (docs/mocks/pages/fix-connection/). */
export class FixConnectionPage {
  readonly title: Locator;
  readonly lead: Locator;
  readonly tip: Locator;
  readonly back: Locator;
  /** The steps by name, with the current one marked. */
  readonly currentStep: Locator;
  readonly steps: Locator;
  /** "Step 2 of 4", which a phone shows in place of the list. */
  readonly count: Locator;
  /** The step's cards: answers, things to do, or things to do in order. */
  readonly cards: Locator;
  readonly cardNames: Locator;
  readonly ticks: Locator;
  /** The foot's main and quiet buttons, and what the last search came to. */
  readonly main: Locator;
  readonly quiet: Locator;
  readonly status: Locator;
  readonly found: Locator;
  readonly panel: Locator;
  /** What the app knows of this device. */
  readonly known: Locator;
  /** The headings of an end, the steps still open, and the report with its button. */
  readonly ends: Locator;
  readonly openSteps: Locator;
  readonly report: Locator;
  readonly copy: Locator;
  /** The seconds the bike has still to go without power. */
  readonly timer: Locator;
  /** What a screen reader was last told. */
  readonly announced: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
    this.lead = page.locator('.fix-step__lead');
    this.tip = page.locator('.fix-step__tip');
    this.back = page.getByRole('button', { name: 'Back', exact: true });
    this.steps = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
    this.currentStep = page.locator('.fix-steps__step[aria-current="step"]');
    this.count = page.locator('.fix-steps__count');
    this.cards = page.locator('.fix-card');
    this.cardNames = page.locator('.fix-card__name');
    this.ticks = page.getByRole('checkbox');
    this.main = page.locator('.fix-actions__main');
    this.quiet = page.locator('.fix-actions__quiet');
    this.status = page.locator('.fix-actions__status');
    this.found = page.locator('.fix-found');
    this.panel = page.locator('.fix-panel');
    this.known = page.locator('.fix-known__fact');
    this.ends = page.getByRole('main').getByRole('heading', { level: 2 });
    this.openSteps = page.locator('.fix-end__step');
    this.report = page.getByRole('region', { name: 'What we checked' });
    this.copy = page.locator('.fix-report__copy');
    this.timer = page.getByRole('timer');
    this.announced = page.locator('.live-announcer');
  }

  async open(): Promise<void> {
    await this.page.goto('/connect/fix');
  }

  /** Answers step 1. */
  async light(answer: 'Blinking' | 'Steady' | 'Off' | "Can't tell"): Promise<void> {
    await this.page.getByRole('button', { name: answer }).click();
  }

  /** The step called `name` in the list, with what it says of itself beyond its name. */
  step(name: string): Locator {
    return this.steps.filter({ hasText: name });
  }

  /** Every view a rider meets going on from step 1 without looking for the bike, each a step that opens it. */
  walkThrough(): (() => Promise<void>)[] {
    const on = (title: string, press: () => Promise<void>) => async () => {
      await press();
      await expect(this.title).toHaveText(title);
    };
    return [
      on('Check the light', async () => undefined),
      on('Get the light on', () => this.light('Off')),
      on('Most likely, another device has your bike', async () => {
        await this.back.click();
        await this.light('Steady');
      }),
      on('Restart the bike', () => this.quiet.click()),
      on('Leave it unplugged', () => this.main.click()),
      on('Check this device', async () => {
        await this.back.click();
        await this.quiet.click();
      }),
      on('Show every Bluetooth device', () => this.quiet.click()),
      on('We still cannot find your bike', () => this.quiet.click()),
    ];
  }

  /** How far the step can be scrolled, and the page sideways: both 0 when it fits its window. */
  async overflow(): Promise<{ down: number; sideways: number }> {
    return this.page.evaluate(() => {
      const scroll = document.querySelector('.fix__scroll')!;
      const root = document.documentElement;
      return {
        down: scroll.scrollHeight - scroll.clientHeight,
        sideways: root.scrollWidth - root.clientWidth,
      };
    });
  }

  /** Where an element is drawn, in whole CSS pixels. */
  async box(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
    const box = (await locator.boundingBox())!;
    return {
      x: Math.round(box.x),
      y: Math.round(box.y),
      width: Math.round(box.width),
      height: Math.round(box.height),
    };
  }

  /** The size the text of an element is drawn at, in CSS pixels. */
  fontSize(locator: Locator): Promise<number> {
    return locator.evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
  }
}
