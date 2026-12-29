import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { clearDemoBookings, DemoWorkshopService } from './demo-workshop.service';

describe('DemoWorkshopService', () => {
  let service: DemoWorkshopService;

  beforeEach(() => {
    localStorage.clear();
    service = new DemoWorkshopService();
  });

  it('filters workshops by discipline', async () => {
    const list = await firstValueFrom(service.list('tipografia'));
    expect(list.length).toBe(1);
    expect(list[0].discipline.value).toBe('tipografia');
  });

  it('subtracts the booked seats', async () => {
    await firstValueFrom(service.book('tipografia-geometrica-con-reticula', { name: 'Ana', email: 'a@b.es', seats: 3 }));
    const w = await firstValueFrom(service.get('tipografia-geometrica-con-reticula'));
    expect(w.seats_left).toBe(7);
  });

  it('keeps the bookings after a reload, without personal data', async () => {
    const slug = 'tipografia-geometrica-con-reticula';
    await firstValueFrom(service.book(slug, { name: 'Ana', email: 'a@b.es', seats: 3 }));

    const reloaded = await firstValueFrom(new DemoWorkshopService().get(slug));
    expect(reloaded.seats_left).toBe(7);
    expect(JSON.stringify({ ...localStorage })).not.toContain('a@b.es');

    clearDemoBookings();
    expect((await firstValueFrom(new DemoWorkshopService().get(slug))).seats_left).toBe(10);
  });

  it('starts from scratch if the stored data is damaged', async () => {
    localStorage.setItem('taller-reservas-demo', '{no es json');
    expect((await firstValueFrom(new DemoWorkshopService().list())).length).toBe(6);
  });

  it('rejects a booking over capacity with a 422, like the API', async () => {
    await expect(
      firstValueFrom(service.book('cartel-constructivista', { name: 'Ana', email: 'a@b.es', seats: 4 })),
    ).rejects.toSatisfy((e: HttpErrorResponse) => e.status === 422 && e.error.message.includes('2 plazas'));
  });
});
