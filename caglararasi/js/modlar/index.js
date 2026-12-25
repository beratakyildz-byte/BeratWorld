// Mod fabrikası: oda ayarındaki mod kimliğinden kurucu tarafı mod nesnesini üretir.
import { OyunModu } from './modlar.js';
import { SilahYarisi } from './silahYarisi.js';
import { Eleme } from './eleme.js';
import { Salgin } from './salgin.js';
import { Saklambac } from './saklambac.js';

const SINIF = { silahYarisi: SilahYarisi, eleme: Eleme, salgin: Salgin, saklambac: Saklambac };
export function modOlustur(api, oda) {
  const C = SINIF[oda.mod] || OyunModu;
  return new C(api, oda);
}
export * from './modlar.js';
