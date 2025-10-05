# HelpMe Backend API

Bu proje, HelpMe mobil uygulaması için OpenAI entegrasyonlu backend API'sidir.

## 🚀 Özellikler

- **OpenAI GPT-4 Entegrasyonu**: Akıllı yerel keşif önerileri
- **Görüntü Analizi**: OpenAI Vision API ile resim analizi
- **Güvenlik**: Rate limiting, CORS, Helmet ile güvenlik
- **Hata Yönetimi**: Kapsamlı hata işleme ve logging
- **Environment Variables**: Güvenli API key yönetimi

## 📦 Kurulum

```bash
# Bağımlılıkları yükle
npm install

# Environment dosyasını ayarla
cp .env.example .env
# .env dosyasında OpenAI API key'ini ayarla

# Geliştirme modunda çalıştır
npm run dev

# Production modunda çalıştır
npm start
```

## 🔧 Environment Variables

`.env` dosyasında aşağıdaki değişkenleri ayarlayın:

```env
OPENAI_API_KEY=your_openai_api_key_here
PORT=3001
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000,exp://192.168.1.100:8081
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## 🛠 API Endpoints

### Health Check
```
GET /health
```

### Chat API
```
POST /api/chat
Content-Type: application/json

{
  "message": "Kahve içebileceğim yerler var mı?",
  "location": "optional_location",
  "preferences": "optional_preferences"
}
```

### Image Analysis
```
POST /api/analyze-image
Content-Type: application/json

{
  "imageUrl": "https://example.com/image.jpg",
  "message": "Bu resimle ilgili yerler öner"
}
```

### Voice Processing (Coming Soon)
```
POST /api/voice
Content-Type: application/json

{
  "audio": "base64_audio_data"
}
```

## 📱 Mobil App Integration

Mobil uygulama `src/services/api.js` dosyası üzerinden backend ile iletişim kurar:

```javascript
import APIService from '../services/api';

// Chat mesajı gönder
const response = await APIService.sendMessage('Yakında kafe var mı?');

// Resim analiz et
const imageResponse = await APIService.analyzeImage(imageUrl, 'Bu resimle ilgili öneriler');
```

## 🔒 Güvenlik Özellikleri

- **Rate Limiting**: IP başına dakikada maksimum istek limiti
- **CORS**: Sadece izin verilen domain'lerden erişim
- **Helmet**: HTTP güvenlik header'ları
- **Input Validation**: Gelen verilerin doğrulanması
- **Error Handling**: Güvenli hata mesajları

## 🚦 Çalıştırma

1. **Geliştirme**:
   ```bash
   npm run dev
   ```
   Server http://localhost:3001 adresinde çalışacak

2. **Production**:
   ```bash
   npm start
   ```

3. **Health Check**:
   ```bash
   curl http://localhost:3001/health
   ```

## 📋 Scripts

- `npm start` - Production modunda server çalıştır
- `npm run dev` - Development modunda server çalıştır (nodemon ile)
- `npm test` - Testleri çalıştır (henüz implement edilmedi)

## 🤝 Contribution

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

Bu proje MIT lisansı altındadır.