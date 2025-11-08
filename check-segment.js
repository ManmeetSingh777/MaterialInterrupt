const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

p.chapterAudioSegment.findFirst({
  where: { documentId: 'cmhlt5f6z0000osw52qg36diz' },
  include: { wordTimings: { take: 10 } }
}).then(seg => {
  if (!seg) {
    console.log('NO SEGMENT FOUND');
  } else {
    console.log('SEGMENT FOUND');
    console.log('  ID:', seg.id);
    console.log('  Word timings count:', seg.wordTimings.length);
    if (seg.wordTimings.length > 0) {
      console.log('  First 5 timings:');
      seg.wordTimings.slice(0, 5).forEach((t, i) => {
        console.log('    ', i, '"' + t.word + '"', '[' + t.startTime.toFixed(3) + 's - ' + t.endTime.toFixed(3) + 's]');
      });
    }
  }
  p.$disconnect();
  process.exit(0);
}).catch(e => {
  console.error('ERROR:', e.message);
  p.$disconnect();
  process.exit(1);
});

