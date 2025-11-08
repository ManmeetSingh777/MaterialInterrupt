const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function deleteAll() {
  try {
    console.log('Deleting segments for document cmhlt5f6z0000osw52qg36diz...');
    
    const deleted = await p.chapterAudioSegment.deleteMany({
      where: {
        documentId: 'cmhlt5f6z0000osw52qg36diz'
      }
    });
    
    console.log('Deleted segments:', deleted.count);
    
    const remaining = await p.chapterAudioSegment.count({
      where: { documentId: 'cmhlt5f6z0000osw52qg36diz' }
    });
    console.log('Remaining segments:', remaining);
    
    await p.$disconnect();
    process.exit(0);
  } catch(e) {
    console.error('Error:', e.message);
    await p.$disconnect();
    process.exit(1);
  }
}

deleteAll();

