import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  afterNextRender,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RIDE_SOUND } from '@telo/api';
import { Button } from '@telo/components';
import { playlistLink } from '@telo/domain';

@Component({
  selector: 'wz-manage-music',
  imports: [Button],
  templateUrl: './manage-music.html',
  styleUrl: './manage-music.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ManageMusic {
  private readonly sound = inject(RIDE_SOUND);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly closed = output<void>();
  protected readonly draft = signal([...this.sound.playlist()]);
  protected readonly warning = signal('');
  protected readonly temporary = signal(false);

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected rename(index: number, title: string): void {
    this.draft.update((list) =>
      list.map((entry, i) => (i === index ? { ...entry, title } : entry)),
    );
  }

  protected move(index: number, delta: number): void {
    const list = [...this.draft()];
    const [entry] = list.splice(index, 1);
    list.splice(index + delta, 0, entry);
    this.draft.set(list);
  }

  protected remove(index: number): void {
    this.draft.update((list) => list.filter((_, i) => i !== index));
    this.warning.set('');
  }

  protected add(link: HTMLInputElement, name: HTMLInputElement): boolean {
    const entry = playlistLink(link.value, name.value);
    if (!entry)
      this.warning.set(
        'Enter a YouTube video link. The class video is already available separately.',
      );
    else if (this.draft().some((v) => v.videoId === entry.videoId))
      this.warning.set('This video is already in your playlist.');
    else {
      this.draft.update((list) => [...list, entry]);
      this.warning.set('');
      link.value = '';
      name.value = '';
      return true;
    }
    link.focus();
    return false;
  }

  protected save(link: HTMLInputElement, name: HTMLInputElement): void {
    if ((link.value || name.value) && !this.add(link, name)) return;
    if (this.sound.savePlaylist(this.draft())) this.dialog().nativeElement.close();
    else this.temporary.set(true);
  }
}
