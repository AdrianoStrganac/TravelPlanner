import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const CATEGORY_LABELS = {
  smještaj: 'Smjestaj',
  prijevoz: 'Prijevoz',
  hrana: 'Hrana',
  atrakcija: 'Atrakcija',
  kupovina: 'Kupovina',
  ostalo: 'Ostalo'
};

// Pomoćna: skida hrvatske dijakritike za PDF (default jsPDF font ne podržava)
const stripAccents = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/š/g, 's').replace(/Š/g, 'S')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/č/g, 'c').replace(/Č/g, 'C')
    .replace(/ć/g, 'c').replace(/Ć/g, 'C')
    .replace(/ž/g, 'z').replace(/Ž/g, 'Z');
};

const formatDate = (d) => {
  if (!d) return '';
  return new Date(d).toLocaleDateString('hr-HR', { day: 'numeric', month: 'long', year: 'numeric' });
};

const formatDayHeader = (d) => {
  return stripAccents(new Date(d).toLocaleDateString('hr-HR', { weekday: 'long', day: 'numeric', month: 'long' }));
};

const formatDuration = (minutes) => {
  if (!minutes || minutes <= 0) return '-';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}h ${m}min`;
  if (h) return `${h}h`;
  return `${m}min`;
};

export function exportTripToPDF(trip, activities) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  // ── Header / naslov ─────────────────────────
  doc.setFillColor(29, 158, 117); // teal
  doc.rect(0, 0, pageWidth, 35, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text(stripAccents(trip.name), margin, 18);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  const subtitle = `${formatDate(trip.start_date)} - ${formatDate(trip.end_date)}`;
  doc.text(stripAccents(subtitle), margin, 27);

  if (trip.destination) {
    doc.text(stripAccents(`Destinacija: ${trip.destination}`), pageWidth - margin, 27, { align: 'right' });
  }

  // ── Sažetak ─────────────────────────────────
  doc.setTextColor(40, 40, 40);
  let y = 50;

  const totalCost = activities.reduce((s, a) => s + parseFloat(a.price || 0), 0);
  const budget = parseFloat(trip.budget || 0);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(stripAccents('Sazetak putovanja'), margin, y);
  y += 8;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);

  const summaryItems = [
    ['Ukupni troskovi:', `EUR ${totalCost.toFixed(2)}`],
    ['Broj aktivnosti:', `${activities.length}`],
  ];
  if (budget > 0) {
    summaryItems.push(['Budzet:', `EUR ${budget.toFixed(2)}`]);
    summaryItems.push([
      'Preostalo:',
      `${budget - totalCost >= 0 ? '+' : ''}EUR ${(budget - totalCost).toFixed(2)}`
    ]);
  }

  summaryItems.forEach(([label, value]) => {
    doc.setTextColor(100, 100, 100);
    doc.text(label, margin, y);
    doc.setTextColor(20, 20, 20);
    doc.setFont('helvetica', 'bold');
    doc.text(value, margin + 50, y);
    doc.setFont('helvetica', 'normal');
    y += 6;
  });

  if (trip.description) {
    y += 4;
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(9);
    const splitDesc = doc.splitTextToSize(stripAccents(trip.description), pageWidth - margin * 2);
    doc.text(splitDesc, margin, y);
    y += splitDesc.length * 5;
  }

  y += 8;

  // ── Aktivnosti po danima ─────────────────────
  if (activities.length === 0) {
    doc.setFontSize(11);
    doc.setTextColor(150, 150, 150);
    doc.text(stripAccents('Nema dodanih aktivnosti.'), margin, y);
  } else {
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(40, 40, 40);
    doc.text(stripAccents('Plan po danima'), margin, y);
    y += 8;

    // Grupiraj po danu
    const byDay = {};
    activities.forEach(a => {
      const day = new Date(a.date).toDateString();
      if (!byDay[day]) byDay[day] = [];
      byDay[day].push(a);
    });
    const days = Object.entries(byDay).sort(([a], [b]) => new Date(a) - new Date(b));

    days.forEach(([day, acts]) => {
      // Provjera da li trebamo novu stranicu
      if (y > pageHeight - 50) {
        doc.addPage();
        y = 20;
      }

      // Naslov dana
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(29, 158, 117);
      doc.text(formatDayHeader(day), margin, y);
      y += 2;

      // Tablica aktivnosti za taj dan
      const rows = acts.map(a => [
        stripAccents(a.time || '-'),
        stripAccents(a.name),
        stripAccents(CATEGORY_LABELS[a.category] || a.category),
        formatDuration(a.duration_minutes),
        stripAccents(a.location || '-'),
        `EUR ${parseFloat(a.price || 0).toFixed(2)}`
      ]);

      autoTable(doc, {
        startY: y + 2,
        head: [['Vrijeme', 'Aktivnost', 'Kategorija', 'Trajanje', 'Lokacija', 'Cijena']],
        body: rows,
        margin: { left: margin, right: margin },
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [240, 240, 240], textColor: [80, 80, 80], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [250, 250, 250] },
        columnStyles: {
          0: { cellWidth: 18 },
          2: { cellWidth: 22 },
          3: { cellWidth: 20 },
          5: { halign: 'right', cellWidth: 22 }
        }
      });

      y = doc.lastAutoTable.finalY + 8;
    });
  }

  // ── Footer (na svakoj stranici) ──────────────
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.setFont('helvetica', 'normal');
    doc.text(
      stripAccents(`Travel Planner | Generirano: ${new Date().toLocaleDateString('hr-HR')}`),
      margin,
      pageHeight - 8
    );
    doc.text(`Stranica ${i} / ${pageCount}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
  }

  // ── Spremi ────────────────────────────────────
  const filename = `putovanje-${stripAccents(trip.name).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`;
  doc.save(filename);
}
