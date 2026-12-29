import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

const font = (name: string) => path.resolve(process.cwd(), `server/assets/fonts/NotoSansTelugu-${name}.ttf`);
const LOGO = path.resolve(process.cwd(), 'src/assets/images/hospital_logo.png');

const STATUS: Record<string, string> = {
  requested: 'Waiting for hospital approval',
  confirmed: 'Confirmed',
  checked_in: 'Checked in',
  in_consultation: 'In consultation',
  completed: 'Completed',
  no_show: 'Did not attend',
};
const PAYMENT: Record<string, string> = {
  not_required: 'No fee',
  due_at_hospital: 'To be paid at the hospital',
  paid: 'Paid',
  refund_due: 'Refund due',
  refunded: 'Refunded',
};

/** The PDF's built-in font has no Telugu letters, so those runs switch to Noto Sans Telugu. */
function write(doc: PDFKit.PDFDocument, text: string, x: number, y: number, width: number, bold = false) {
  const runs = text.match(/[\u0C00-\u0C7F\u200C\u200D]+|[^\u0C00-\u0C7F\u200C\u200D]+/g) ?? [''];
  runs.forEach((run, i) => {
    const telugu = /[\u0C00-\u0C7F]/.test(run);
    doc.font(telugu ? (bold ? 'TeluguBold' : 'Telugu') : bold ? 'Helvetica-Bold' : 'Helvetica');
    // Alphabetic baseline keeps both scripts on one line.
    const options = { width, baseline: 'alphabetic' as const, continued: i < runs.length - 1 };
    if (i === 0) doc.text(run, x, y, options);
    else doc.text(run, options);
  });
}

function formatDate(date: string, time: string) {
  const at = new Date(`${date}T${time}:00Z`);
  const day = new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeZone: 'UTC' }).format(at);
  const clock = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(at);
  return { day, clock };
}

export function buildSlip(a: any, settings: any): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'A5', margin: 36, info: { Title: `Appointment ${a.referenceId}` } });
  doc.registerFont('Telugu', font('Regular'));
  doc.registerFont('TeluguBold', font('Bold'));
  const done = new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const left = 36;
  const width = doc.page.width - 72;
  if (fs.existsSync(LOGO)) doc.image(LOGO, left, 30, { width: 52 });
  doc.fillColor('#0B2545').font('Helvetica-Bold').fontSize(13).text(settings.hospitalName.en, 100, 36, { width: width - 64 });
  const contact = [settings.address?.en, settings.receptionPhone && `Phone: ${settings.receptionPhone}`].filter(Boolean).join('  |  ');
  doc.fontSize(8).fillColor('#475467');
  if (contact) write(doc, contact, 100, doc.y + 9, width - 64);

  doc.rect(left, 94, width, 46).fill('#0F766E');
  doc.fillColor('#FFFFFF').font('Helvetica').fontSize(9).text(
    a.status === 'requested' ? 'APPOINTMENT REQUEST (NOT YET CONFIRMED)' : 'APPOINTMENT SLIP',
    left + 12,
    102
  );
  doc.font('Helvetica-Bold').fontSize(15).text(a.referenceId, left + 12, 116);

  const { day, clock } = formatDate(a.date, a.time);
  // The built-in PDF font also has no rupee sign.
  const fee = typeof a.payment.amountPaise === 'number' ? `Rs. ${(a.payment.amountPaise / 100).toLocaleString('en-IN')}` : 'Ask at the hospital desk';
  const rows: [string, string][] = [
    ['Patient', `${a.patient.fullName}  (${a.patient.age} years, ${a.patient.gender})`],
    ['Mobile', a.patient.phone],
    ['Doctor', [a.doctor?.name?.en, a.doctor?.designation?.en].filter(Boolean).join(', ')],
    ['Department', a.doctor?.department?.name?.en ?? '-'],
    ['Date', day],
    ['Time', `${clock} (IST)`],
    ['Consultation', a.consultationType === 'video' ? 'Video call' : a.consultationType === 'phone' ? 'Phone call' : 'In person at the hospital'],
    ['Status', STATUS[a.status] ?? a.status],
    ['Consultation fee', fee],
    ['Payment', PAYMENT[a.payment.status] ?? a.payment.status],
  ];
  let y = 156;
  for (const [label, value] of rows) {
    doc.fillColor('#475467').font('Helvetica').fontSize(9).text(label, left, y + 1, { width: 100 });
    doc.fillColor('#0B2545').fontSize(10.5);
    write(doc, value, left + 108, y + 9, width - 108, true);
    y = Math.max(doc.y - 9, y + 14) + 7;
    doc.moveTo(left, y - 4).lineTo(left + width, y - 4).lineWidth(0.5).strokeColor('#E2E8F0').stroke();
  }
  doc.fillColor('#475467').font('Helvetica').fontSize(8.5).text(
    'Please show this slip at the hospital desk. For a medical emergency, do not wait for your appointment: call 112.',
    left,
    y + 10,
    { width }
  );
  doc.end();
  return done;
}
