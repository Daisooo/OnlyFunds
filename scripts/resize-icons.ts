import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const inputIcon = './public/icons/icon-512x512.png';
const outputDir = './public/icons';

async function resizeIcons() {
  // Ensure output directory exists
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Get the input icon buffer
  const inputBuffer = fs.readFileSync(inputIcon);

  console.log('🖼️ Resizing icons...');

  for (const size of sizes) {
    const outputPath = path.join(outputDir, `icon-${size}x${size}.png`);
    
    try {
      await sharp(inputBuffer)
        .resize(size, size, {
          fit: 'contain',
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .png()
        .toFile(outputPath);
      
      console.log(`✅ Created: icon-${size}x${size}.png`);
    } catch (error) {
      console.error(`❌ Failed to create icon-${size}x${size}.png:`, error);
    }
  }

  // Create favicon
  try {
    await sharp(inputBuffer)
      .resize(32, 32)
      .png()
      .toFile('./public/favicon.png');
    console.log('✅ Created: favicon.png');
    
    await sharp(inputBuffer)
      .resize(16, 16)
      .png()
      .toFile('./public/favicon-16x16.png');
    console.log('✅ Created: favicon-16x16.png');
    
    await sharp(inputBuffer)
      .resize(32, 32)
      .png()
      .toFile('./public/favicon-32x32.png');
    console.log('✅ Created: favicon-32x32.png');
    
    // Create apple-touch-icon
    await sharp(inputBuffer)
      .resize(180, 180)
      .png()
      .toFile('./public/apple-touch-icon.png');
    console.log('✅ Created: apple-touch-icon.png');
  } catch (error) {
    console.error('❌ Failed to create favicons:', error);
  }

  console.log('🎉 Icon resizing completed!');
}

resizeIcons().catch(console.error);
