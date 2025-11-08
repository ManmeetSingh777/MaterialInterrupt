const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function clearCache() {
  try {
    // Delete audio segments (sentenceTimings will cascade if table exists)
    const segmentDeleted = await prisma.chapterAudioSegment.deleteMany({
      where: {
        documentId: 'cmhlt5f6z0000osw52qg36diz',
      },
    });
    console.log(`Deleted ${segmentDeleted.count} audio segments`);
    console.log('✅ Cache cleared successfully');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

clearCache();
