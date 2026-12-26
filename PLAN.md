# ROUGE — Mobil Uygulama Tasarım ve Ekran Planı

## 1. Proje Özeti

**ROUGE**, Expo (React Native + TypeScript) ile geliştirilmiş, **Android ve iOS** uyumlu, koyu bordo lüks estetiğe sahip bir makyaj görünümü analiz, cilt alt tonu / renk paleti keşfi, makyaj çantası envanter eşleştirme ("sadece eksiğini al") ve kayıtlı reçete uygulamasıdır.

- **Marka Kimliği:** `ROUGE` (aralıklı serif logo başlığı `R   O   U   G   E`, özel bordo/altın fırça uygulama ikonu ve açılış ekranı)
- **Paket / Bundle ID:** `com.rouge.app` (`slug`: `rouge`)
- **EAS Yapılandırması:** `owner`: `gizemm04`, `extra.eas.projectId`: `28b4bf17-1d50-40c1-8eb0-aad265fae2fb`
- **APK Üretim Profili (`eas.json`):** Proje kök dizininde (`package.json` ile aynı klasörde) yer alır; `development`, `preview` ve `production` profillerinin **tamamında** `"android": { "buildType": "apk" }` tanımlıdır.
- **Teknoloji Yığını:** Expo SDK 54 (`~54.0.38`), React Native `0.81.5`, React `19.1.0`, TypeScript `~5.9.2`, `expo-font`, `@expo-google-fonts/playfair-display`, `@expo-google-fonts/inter`, `expo-linear-gradient`, `expo-image-picker`, `expo-image-manipulator`, `expo-haptics`, `expo-status-bar`, `expo-system-ui`, `@react-native-async-storage/async-storage`, `react-native-safe-area-context`, `@expo/vector-icons`, `jpeg-js`.
- **Dil Desteği:** İngilizce (`en`, varsayılan), Türkçe (`tr`) ve 11 yaygın küresel dil olmak üzere toplam **13 dil** desteklenir:
  - English (`en`), Türkçe (`tr`), Deutsch (`de`), Français (`fr`), Español (`es`), Italiano (`it`), Nederlands (`nl`), Svenska (`sv`), Norsk (`nb`), Dansk (`da`), 日本語 (`ja`), 한국어 (`ko`), Português (`pt`).
  - Ayarlar ve dil seçici ekranlarında kullanıcı dostu yerel dil adları ve ülke/bölge etiketleri gösterilir; teknik sınıflandırma ifadeleri yer almaz.
  - Kaydedilen tüm analizler ham çevrilmiş metin yerine yapılandırılmış anahtarlarla saklandığı için dil değiştirildiğinde geçmiş reçete ve renk paletleri de anında yeni dile çevrilir.

---

## 2. Görsel Tasarım Sistemi

| Öğe | Renk / Stil Değeri | Kullanım Yeri |
|---|---|---|
| **Ekran Arka Plan Gradyanı** | `#36101B` → `#270B14` → `#18060B` | Tüm ekranların tam boy dikey bordo kadife arka planı |
| **Kemerli Ayna Kartı** | `#4D1C2D` → `#371220` → `#280B15` (`rgba(229,187,173,0.24)` kenarlık) | Analiz Et ekranındaki yüksek üst kemerli ayna alanı |
| **Kart Yüzeyi** | `#2D0E18` (`rgba(229,187,173,0.16)` kenarlık) | Çanta özeti, ürün kartları, kayıtlı reçeteler ve ayar kartları |
| **Gömülü Giriş Kutusu** | `#220912` (`rgba(229,187,173,0.22)` kenarlık) | Virgülle ürün ekleme alanı ve modal metin girişleri |
| **Ana CTA Butonu** | `#F5E1D3` → `#E9C5B2` → `#DAA792` (metin `#220912`) | `Galeriden seç`, `Kamerayla Çek (Etiket Oku)` ve ana onay butonları |
| **İkincil CTA Butonu** | `rgba(52,18,29,0.85)` (`rgba(232,195,182,0.34)` kenarlık, metin `#FAF2EE`) | `Fotoğraf çek`, `Selfie çek`, `Galeriden Seç` (Çantam), `+ Çantama Ekle` |
| **Segment Geçiş Çubuğu** | Zemin `#290C16`, aktif hap `#FBF4EC` (`#220912` metin), pasif `#C9A7A2` | `Görünümden analiz` / `Bana ne yakışır?` geçişi |
| **Alt Gezinme Çubuğu** | Kapsül `#220911`, aktif sekme `#471928` | `Analiz et`, `Çantam`, `Kaydedilenler` |
| **Marka & Metin Renkleri** | Marka `#F0D7C9`, ana metin `#FAF2EE`, ikincil `#B99492`, soluk `#8C6669` | Başlıklar, alt açıklamalar ve ipuçları |
| **Durum Renkleri** | Mevcut `#7FD1AE`, Eksik `#F2B89B`, Silme/Uyarı `#F28B9A` | Çanta eşleşme rozetleri, filtreler ve silme onayları |
| **Tipografi** | `Playfair Display` (başlıklar ve `ROUGE` logosu) + `Inter` (arayüz metinleri) | Lüks editoryal başlıklar ve yüksek okunabilirlikli gövde metni |

Tüm onay ve uyarı diyaloglarında sistem `Alert.alert` yerine koyu bordo tasarımla uyumlu **`ConfirmSheetModal`** bileşeni kullanılır. Tüm ekranlar `useSafeAreaInsets` ve `ScrollView` / `KeyboardAvoidingView` ile güvenli alanlara tam uyumludur.

---

## 3. Ekranlar, Butonlar ve Tıklanınca Ne Olacağı

### 3.1. Analiz Et — Görünümden Analiz (`AnalyzeScreen`, `look` modu)
Üstte aralıklı `R O U G E` başlığı ve sağda dairesel **Ayarlar** (`⚙`) butonu, altında büyük serif başlık (*"Beğendiğin görünümü çöz, sadece eksiğini al."*), segment geçiş çubuğu, kemerli ayna kartı, alt çanta durum kartı ve yüzen 3 sekmeli alt çubuk yer alır.

| Buton / Kontrol | Tıklanınca Ne Olur? |
|---|---|
| **Ayarlar (`⚙`)** | Dil seçimi, tercihler, örnek önizleme ve veri yönetimi bulunan `SettingsScreen` ekranını açar. |
| **Segment: `Görünümden analiz`** | Ayna kartını makyaj görünümü çözümleme modunda tutar ve alt çanta özet kartını gösterir. |
| **Segment: `Bana ne yakışır?`** | Ekranı cilt alt tonu ve renk paleti analiz moduna geçirir. |
| **`Galeriden seç` (Şampanya Ana Buton)** | Fotoğraf galerisi iznini ister (`expo-image-picker`), seçilen makyaj fotoğrafını yerel piksel motoruyla analiz eder ve `LookResultScreen` ekranını açar. İzin verilmezse `ConfirmSheetModal` üzerinden örnek görünüm önizlemesi seçeneği sunar. |
| **`Fotoğraf çek` (Koyu Bordo Buton)** | Kamerayı açar, çekilen fotoğrafın renk/bitiş değerlerini çözümler ve `LookResultScreen` ekranına geçer. Kamera kullanılamıyorsa veya izin reddedilirse galeri/örnek seçeneklerini içeren onay kartını açar. |
| **Alt Çanta Kartı (`+ Ekle` / `Düzenle`)** | Doğrudan `Çantam` sekmesine yönlendirir; çanta doluysa mevcut ürün sayısını ve hızlı düzenleme erişimini gösterir. |
| **Alt Sekmeler (`Analiz et` / `Çantam` / `Kaydedilenler`)** | İlgili ana sekmeler arasında anlık geçiş yapar. |

### 3.2. Analiz Et — Bana Ne Yakışır? (`AnalyzeScreen`, `undertone` modu)
Başlık *"Cilt alt tonunu keşfet, renk paletini bul."* olarak güncellenir; kemerli ayna kartı içinde güneş ikonu, *"Gün ışığında bir fotoğrafını yükle"* başlığı ve alt ton / kontrast / ruj, allık, kontür ve far paleti açıklaması görünür.

| Buton / Kontrol | Tıklanınca Ne Olur? |
|---|---|
| **Segment: `Görünümden analiz`** | Görünüm çözümleme moduna geri döner. |
| **`Galeriden seç` (Şampanya Ana Buton)** | Galeriden gün ışığı fotoğrafı seçtirir; YCbCr cilt pikseli, sıcaklık ve kontrast oranını hesaplayıp `UndertoneResultScreen` ekranını açar. |
| **`Selfie çek` (Koyu Bordo Buton)** | Ön kamerayı açarak selfie çeker, alt ton/kontrast/mevsim sınıflandırmasını yapıp `UndertoneResultScreen` ekranını açar. İzin yoksa veya kamera yoksa galeri/örnek önizleme seçeneklerini gösterir. |

### 3.3. Görünüm Reçetesi ve Alışveriş Sepeti (`LookResultScreen`)
Fotoğraftan çıkarılan gerçek renk paleti (5 HEX tonu), genel bitiş stili, görünüm adı ve **`Benzer etki için alternatifler`** başlığı altında 6 ürün adımı (Ten, Allık, Far, Eyeliner & Rimel, Dudak, Aydınlatıcı & Bronzer) çanta eşleştirme durumuyla birlikte listelenir. Her adımda benzer etkiyi veren 2 alternatif ürün **marka, ürün adı ve ton** bilgisiyle (ör. `L'Oréal Paris Telescopic Mascara — Carbon Black`) salt metin olarak sunulur. Ekranın altında ve Ayarlar > Hakkında bölümünde *"Önerilen ürünler bilgilendirme amaçlıdır; adı geçen markalarla resmi bir iş birliğimiz bulunmamaktadır."* ibaresi sade bir tasarımla yer alır.

| Buton / Kontrol | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`<`)** | Önceki ekrana (`Analiz et`, `Kaydedilenler` veya `Ayarlar`) döner. |
| **Yer İmi (`Kaydet` / `Kayıttan çıkar`)** | Görünüm reçetesini ve alışveriş listesini `Kaydedilenler` listesine ekler veya çıkarır; bildirim bandı gösterir. |
| **Filtre Hapları (`Tümü` / `Eksikler` / `Çantamdakiler`)** | Reçetedeki 6 ürünü tümü, yalnızca eksik alınacaklar veya çantada zaten bulunanlar olarak filtreler. |
| **Alternatif Yanındaki `+` veya `+ Çantama Ekle`** | Seçilen alternatif ürünü (marka, ürün adı ve tonuyla), kategorisi ve bitişiyle tek dokunuşla `Makyaj Çantam` listesine ekler ve adım durumunu anında `Çantanda Var` olarak günceller. |
| **`Reçeteyi Kaydet` (Alt Ana Buton)** | Görünümü `Kaydedilenler` listesine kaydeder (zaten kayıtlıysa kaldırır). |
| **`Yeni Fotoğraf Analiz Et`** | Kullanıcıyı `Analiz et` ekranına geri götürür. |

### 3.4. Renk Paletim / Cilt Alt Tonu Sonucu (`UndertoneResultScreen`)
Tespit edilen cilt alt tonu (`Sıcak` / `Soğuk` / `Nötr` / `Zeytin`), kontrast düzeyi (`Düşük` / `Orta` / `Yüksek`), renk mevsimi, en yakışan metaller, kaçınılması gereken tonlar, çanta uyum oranı ve kategori filtreleriyle (`Tümü` / `Ruj Paleti` / `Allık Paleti` / `Kontür Paleti` / `Far Paleti`) her kategori için 4'er renkli paletler gösterir.

| Buton / Kontrol | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`<`)** | Önceki ekrana döner. |
| **Yer İmi (`Kaydet` / `Kayıttan çıkar`)** | Renk paletini `Kaydedilenler` listesine ekler veya çıkarır. |
| **Kategori Filtreleri (`Tümü` / `Ruj Paleti` / `Allık Paleti` / `Kontür Paleti` / `Far Paleti`)** | Palet gruplarını kategoriye göre süzer veya tümünü birlikte gösterir. |
| **Renk Kartları (Ruj / Allık / Kontür / Far)** | İlgili tonu seçili hale getirir; altında bitiş tipini, uygulama ipucunu, HEX kodunu ve tek dokunuşluk **`+ Çantama Ekle`** butonunu açar. |
| **Seçili Kartta `+ Çantama Ekle`** | Seçili palet tonunu önerilen kategori ve bitişiyle çantaya kaydeder; çanta uyum oranı anında yeniden hesaplanır. |
| **`Paleti Kaydet`** | Renk paletini `Kaydedilenler` listesine kaydeder veya çıkarır. |

### 3.5. Makyaj Çantam (`BagScreen`)
Başlık *"Makyaj Çantam"* ve açıklama *"Evdeki ürünlerini ekle; analizlerde elindekileri tanıyıp gereksiz alışverişi önleyelim."* şeklinde yer alır.

| Buton / Kontrol | Tıklanınca Ne Olur? |
|---|---|
| **`Kamerayla Çek (Etiket Oku)`** | Kamerayı açıp ürün etiketi/ambalajı fotoğrafı alır, baskın pigment rengini çıkarır ve düzenlenebilir **`LabelScanModal`** ürün onay kartını açar. |
| **`Galeriden Seç`** | Fotoğraf galerisinden ürün veya etiket fotoğrafı seçtirir, baskın rengi çıkarıp **`LabelScanModal`** onay kartını açar. İzin verilmezse `ConfirmSheetModal` üzerinden Ayarlar'a gitme veya manuel ekleme seçeneği sunar. |
| **Metin Girişi (`Örn: Maybelline Fit Me 110...`)** | Virgülle, noktalı virgülle veya satır sonuyla birden fazla ürün adı girmeye izin verir. |
| **`+ Çantama Ekle`** | Girilen ürünleri ayrıştırır, çok dilli anahtar kelimelere göre kategori/bitiş/renk tonu atar, mükerrerleri ayıklayarak çantaya ekler. |
| **Kategori Filtreleri** | Ürünler eklendikten sonra listeyi kategoriye göre filtreler (`Tümü`, `Ten`, `Allık`, `Far`, `Göz`, `Dudak`, `Kontür/Aydınlatıcı`, `Diğer`). |
| **Ürün Düzenle (Kalem)** | Ürün adı, kategorisi ve bitişini düzenlemek için `LabelScanModal` penceresini düzenleme modunda açar. |
| **Ürün Sil (Çöp Kutusu)** | `ConfirmSheetModal` onayıyla ilgili ürünü çantadan kaldırır. |

### 3.6. Kaydedilenler (`SavedScreen`)
Başlık *"Kaydedilenler"* ve açıklama *"Kaydettiğin makyaj reçetelerine ve alışveriş sepetlerine tek tıkla dön."* şeklindedir.

| Buton / Kontrol | Tıklanınca Ne Olur? |
|---|---|
| **Filtre Hapları (`Tümü` / `Görünüm Reçeteleri` / `Renk Paletim`)** | Kayıtları türüne göre süzer. |
| **Kayıtlı Kart** | İlgili `LookResultScreen` veya `UndertoneResultScreen` detay ekranını güncel çanta eşleşmesiyle ve aktif dilde yeniden açar. |
| **Sil / Yer İmi Kaldır Butonu** | `ConfirmSheetModal` onayıyla kaydı kalıcı olarak kaldırır. |

### 3.7. Ayarlar (`SettingsScreen`)

| Buton / Kontrol | Tıklanınca Ne Olur? |
|---|---|
| **Geri (`<`)** | Önceki aktif sekmeye döner. |
| **Dil Seçimi Satırı** | 13 dili (İngilizce varsayılan, Türkçe ve 11 küresel dil) bayrak, yerel ad ve bölge bilgisiyle gösteren arama destekli `LanguagePickerModal` penceresini açar. Seçilen dil anında tüm uygulamaya uygulanır ve cihazda saklanır. |
| **Haptik Geri Bildirim Anahtarı** | Dokunma titreşimlerini (`expo-haptics`) açıp kapatır. |
| **Otomatik Çanta Eşleştirme Anahtarı** | Analiz sonuçlarında çantadaki ürünlerle otomatik eşleşme kontrolünü açıp kapatır. |
| **Örnek Görünüm Önizleme** | Kamera veya galeri kullanmadan yerleşik bir örnek makyaj reçetesi açar (tasarım ve çeviri testi için). |
| **Örnek Renk Paletimi Önizle** | Yerleşik bir örnek cilt alt tonu / renk paleti sonucu açar. |
| **Çantamı Temizle** | `ConfirmSheetModal` onayıyla kayıtlı tüm makyaj çantası ürünlerini siler. |
| **Kaydedilenleri Temizle** | `ConfirmSheetModal` onayıyla kaydedilen tüm reçete ve paletleri siler. |

---

## 4. Yerel Analiz Motoru, Çanta Eşleştirme ve Gizlilik

- **Cihaz İçi Görsel Analiz (`src/utils/colorAnalysis.ts`):**
  - Fotoğraflar `expo-image-manipulator` ile 96px genişliğe küçültülüp base64 JPEG olarak `jpeg-js` (`useTArray: true`) ile saf TypeScript ortamında (Node `Buffer` kullanmadan) çözülür.
  - Görünüm analizinde üst (göz/far), yan orta (yanak/allık), alt orta (dudak) bölgelerindeki ortalama/baskın pigment renkleri ve ışık yansıma varyansı (parlak, ıslak, saten, kadife, mat bitiş) hesaplanır.
  - Alt ton analizinde YCbCr cilt maskesiyle filtrelenen orta bölge piksellerinden sıcaklık (`R - B`), zeytin/yeşil dengesi ve kontrast (`p90 - p10` parlaklık aralığı) hesaplanarak `warm`, `cool`, `neutral` veya `olive` sınıfı belirlenir.
- **Akıllı Çanta Eşleştirme (`src/utils/bagMatcher.ts`):**
  - Virgülle ayrılmış ürün adları Türkçe, İngilizce ve Avrupa dillerindeki kozmetik anahtar kelimeleriyle kategori, bitiş ve temsili renk koduna dönüştürülür.
  - Her reçete adımı çantadaki ürünlerle kategori + alt ton/renk sıcaklığı uyumu üzerinden eşleştirilerek gereksiz alışveriş önlenir.
- **Gizlilik:** Tüm fotoğraflar yalnızca analiz anında cihaz belleğinde işlenir; kullanıcı profili, çanta ürünleri, kaydedilenler, dil ve tercih ayarları yalnızca cihazda (`AsyncStorage`) saklanır ve hiçbir sunucuya gönderilmez.
