import QRCode from 'qrcode';

const otpAuthUrl = process.argv[2];

if (!otpAuthUrl) {
   throw new Error("Pass the OTP Auth URL as  argument.");
}

async function main(){
   await QRCode.toFile('./qrcode/totp.png', otpAuthUrl);
   console.log("QR Code saved to ./qrcode/totp.png");
}
main().catch((err) => {
   console.error("Error generating QR code:", err);
   process.exit(1);
});