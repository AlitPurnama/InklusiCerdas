export type ScreeningKnowledgeArea =
	| 'umum'
	| 'penglihatan'
	| 'pendengaran'
	| 'berpikir-kognitif'
	| 'fisik'
	| 'sosial-komunikasi'
	| 'komunikasi-sosial-dan-perilaku-berulang'
	| 'motorik-fisik';

export type ScreeningRecommendation = {
	area: ScreeningKnowledgeArea;
	title: string;
	whenToUse: string[];
	guidance: string[];
	classroomStrategies: string[];
	homeSuggestions: string[];
	followUp: string[];
	sourcePage?: string;
	sourceNotes?: string;
	signals?: string[];
	avoid?: string[];
};

export type ScreeningReferenceKnowledge = {
	version: 'inklusicerdas.screening.reference.v1';
	sourceNote: string;
	principles: string[];
	interpretationRules: string[];
	parentLanguageRules: string[];
	nonDiagnosisSafetyRules: string[];
	recommendations: Record<ScreeningKnowledgeArea, ScreeningRecommendation>;
};

export const screeningReferenceKnowledge = {
	version: 'inklusicerdas.screening.reference.v1',
	sourceNote:
		'Referensi umum disarikan dari instrumen screening lokal dan materi pendampingan ABK. Bukan PDF mentah dan bukan data siswa.',
	principles: [
		'Screening awal dipakai untuk menemukan area perhatian, bukan menetapkan diagnosis.',
		'Kesimpulan harus mengikuti data yang diamati dan mencatat area yang belum diamati.',
		'Bahasa harus menghargai anak, tidak memberi label yang menghakimi, dan tidak menyalahkan keluarga.',
		'Rekomendasi harus praktis untuk guru kelas, dapat dicoba bertahap, dan mudah dipantau.',
		'Jika pola belum jelas, sarankan observasi lanjutan sebelum mengambil keputusan besar.'
	],
	interpretationRules: [
		'Pada checklist observasi hambatan, yes berarti indikator hambatan tampak saat observasi.',
		'Pada checklist observasi hambatan, no berarti indikator tidak tampak saat observasi, bukan bukti anak pasti tidak memiliki kebutuhan tertentu.',
		'Pada checklist observasi hambatan, unobserved berarti belum diamati dan tidak boleh menjadi dasar kesimpulan.',
		'Pada asesmen motorik, yes berarti tugas berhasil dilakukan dan tidak boleh dihitung sebagai indikator hambatan.',
		'Pada asesmen motorik, no berarti tugas belum berhasil dilakukan atau menjadi area latihan.',
		'Level keyakinan rendah dipakai saat data sedikit, banyak unobserved, atau pola indikator belum konsisten.',
		'Level keyakinan tinggi hanya dipakai jika data cukup dan pola indikator konsisten pada area yang sama.',
		'Aturan performa 25 persen di bawah rata-rata hanya boleh dipakai sebagai sinyal observasi lanjutan, bukan kesimpulan otomatis.'
	],
	parentLanguageRules: [
		'Gunakan kalimat sederhana, tenang, dan berfokus pada dukungan yang dapat dilakukan di rumah.',
		'Hindari istilah klinis berat jika tidak perlu; jelaskan sebagai area yang perlu diamati atau dilatih.',
		'Jangan menyebut anak nakal, malas, tidak mampu, atau pasti memiliki kondisi tertentu.',
		'Berikan saran kecil yang realistis, misalnya rutinitas, permainan singkat, komunikasi jelas, atau latihan bertahap.',
		'Tutup dengan kalimat dukungan yang menghargai perkembangan bertahap anak.'
	],
	nonDiagnosisSafetyRules: [
		'Jangan memberi diagnosis medis, psikologis, psikiatris, atau label klinis pasti.',
		'Jangan menyarankan obat, terapi klinis spesifik, atau tindakan medis.',
		'Jangan mengganti keputusan guru pendamping, psikolog, dokter, terapis, atau tenaga ahli.',
		'Gunakan frasa seperti indikasi awal, area perhatian, perlu pengamatan lanjutan, atau perlu konfirmasi ahli.',
		'Area komunikasi sosial dan perilaku berulang tidak boleh ditulis sebagai diagnosis autisme.',
		'Rujukan usia 9, 18, 24, dan 30 bulan hanya relevan untuk usia dini; untuk usia sekolah, sarankan observasi lanjutan dan diskusi ahli.',
		'Jika ada tanda keselamatan atau kesehatan yang mengkhawatirkan, sarankan konsultasi dengan pihak berwenang.'
	],
	recommendations: {
		umum: {
			area: 'umum',
			title: 'Strategi umum screening awal',
			whenToUse: [
				'Data masih terbatas',
				'Area spesifik belum tersedia',
				'Pola indikator belum dominan'
			],
			guidance: [
				'Mulai dari observasi lanjutan pada situasi belajar, bermain, dan interaksi harian.',
				'Catat pemicu, bantuan yang efektif, dan perubahan respons anak dari waktu ke waktu.',
				'Gunakan target kecil yang dapat diamati dan dievaluasi mingguan.'
			],
			classroomStrategies: [
				'Beri instruksi singkat satu per satu dan cek pemahaman melalui contoh.',
				'Gunakan jadwal visual sederhana untuk membantu anak mengikuti rutinitas.',
				'Kurangi distraksi, dekatkan anak dengan guru, dan beri waktu respons yang cukup.'
			],
			homeSuggestions: [
				'Bangun rutinitas harian sederhana dan konsisten.',
				'Latih satu keterampilan kecil melalui permainan singkat.',
				'Catat hal yang membantu anak lebih tenang dan fokus.'
			],
			followUp: [
				'Lakukan observasi ulang setelah strategi dicoba.',
				'Diskusikan hasil dengan guru pendamping atau tenaga ahli bila pola makin jelas.'
			]
		},
		penglihatan: {
			area: 'penglihatan',
			title: 'Dukungan area penglihatan',
			whenToUse: [
				'Indikator visual tampak',
				'Anak kesulitan melihat objek, orang, tulisan, atau arah jalan'
			],
			guidance: [
				'Perhatikan apakah anak kesulitan mengenali objek kecil, jarak tertentu, atau kondisi cahaya.',
				'Jangan menyimpulkan gangguan penglihatan permanen tanpa pemeriksaan ahli.',
				'Amati respons anak saat bahan belajar diperbesar, didekatkan, atau diberi kontras tinggi.'
			],
			classroomStrategies: [
				'Tempatkan anak dekat sumber informasi utama dan area dengan pencahayaan stabil.',
				'Gunakan tulisan besar, kontras jelas, benda nyata, dan instruksi verbal pendamping.',
				'Rapikan jalur berjalan dan beri orientasi ruang secara konsisten.'
			],
			homeSuggestions: [
				'Gunakan benda berwarna kontras saat latihan mengenal bentuk atau arah.',
				'Pastikan area bermain cukup terang dan bebas hambatan.',
				'Ajak anak menyebut benda yang disentuh atau didengar untuk memperkuat orientasi.'
			],
			followUp: [
				'Sarankan pemeriksaan penglihatan bila indikator sering muncul.',
				'Bandingkan performa anak pada jarak, ukuran, dan pencahayaan berbeda.'
			]
		},
		pendengaran: {
			area: 'pendengaran',
			title: 'Dukungan area pendengaran dan bahasa',
			whenToUse: [
				'Indikator pendengaran tampak',
				'Respons terhadap suara atau bicara tampak lemah'
			],
			guidance: [
				'Amati respons anak pada suara dekat, jauh, pelan, keras, dan saat tidak melihat pembicara.',
				'Bedakan antara tidak mendengar, belum paham instruksi, kurang perhatian, atau malu merespons.',
				'Jangan menyimpulkan hambatan pendengaran tanpa pemeriksaan ahli.'
			],
			classroomStrategies: [
				'Panggil nama anak, pastikan kontak perhatian, lalu beri instruksi singkat.',
				'Dukung instruksi verbal dengan gambar, gestur, tulisan, atau contoh tindakan.',
				'Kurangi bising latar dan posisikan anak dekat guru saat instruksi penting.'
			],
			homeSuggestions: [
				'Beri instruksi singkat sambil memperlihatkan benda atau tindakan.',
				'Ajak anak menirukan bunyi, kata, atau gestur secara bermain.',
				'Catat situasi suara yang paling mudah direspons anak.'
			],
			followUp: [
				'Sarankan pemeriksaan pendengaran bila respons terhadap suara konsisten lemah.',
				'Diskusikan dukungan komunikasi dengan guru pendamping atau ahli terkait.'
			]
		},
		'berpikir-kognitif': {
			area: 'berpikir-kognitif',
			title: 'Dukungan area berpikir dan kemandirian',
			whenToUse: [
				'Indikator berpikir tampak',
				'Anak kesulitan memahami tugas atau mengurus diri sesuai usia'
			],
			guidance: [
				'Amati kemampuan mengikuti instruksi, menyelesaikan langkah tugas, dan menggeneralisasi latihan.',
				'Bedakan kesulitan memahami, kurang pengalaman, hambatan bahasa, atau faktor emosi.',
				'Gunakan target bertahap dan bukti observasi berulang.'
			],
			classroomStrategies: [
				'Pecah tugas menjadi langkah kecil dengan contoh konkret.',
				'Gunakan pengulangan, benda nyata, gambar urutan, dan bantuan yang dikurangi bertahap.',
				'Berikan umpan balik langsung saat anak mencoba, bukan hanya saat hasil akhir benar.'
			],
			homeSuggestions: [
				'Latih rutinitas mandiri satu langkah dulu, misalnya merapikan alat atau mencuci tangan.',
				'Gunakan gambar urutan kegiatan di rumah.',
				'Puji usaha dan ulangi latihan pada waktu yang sama setiap hari.'
			],
			followUp: [
				'Sarankan asesmen lanjutan bila kesulitan menetap di banyak situasi.',
				'Catat bantuan minimal yang membuat anak berhasil menyelesaikan tugas.'
			]
		},
		fisik: {
			area: 'fisik',
			title: 'Dukungan area fisik dan akses belajar',
			whenToUse: [
				'Indikator fisik tampak',
				'Gerak, postur, genggaman, atau akses alat belajar perlu dukungan'
			],
			guidance: [
				'Amati gerak kasar, gerak halus, postur duduk, kelelahan, dan akses ke alat belajar.',
				'Jangan memaksa gerakan yang menimbulkan nyeri atau risiko jatuh.',
				'Fokus pada akses, keamanan, dan partisipasi anak dalam kegiatan kelas.'
			],
			classroomStrategies: [
				'Atur posisi duduk, meja, alat tulis, dan jalur kelas agar mudah dijangkau.',
				'Berikan alternatif cara menjawab, memegang alat, atau menyelesaikan tugas.',
				'Sisipkan jeda gerak dan latihan ringan sesuai kemampuan anak.'
			],
			homeSuggestions: [
				'Latih aktivitas fungsional ringan seperti mengambil benda, menyusun, atau merapikan.',
				'Gunakan alat yang aman, ukuran sesuai, dan tidak licin.',
				'Hentikan latihan bila anak tampak nyeri, sangat lelah, atau tidak aman.'
			],
			followUp: [
				'Sarankan konsultasi ahli bila ada kekakuan, kelemahan, nyeri, atau risiko jatuh.',
				'Pantau apakah perubahan posisi atau alat bantu membuat anak lebih mandiri.'
			]
		},
		'sosial-komunikasi': {
			area: 'sosial-komunikasi',
			title: 'Dukungan area sosial dan komunikasi',
			whenToUse: [
				'Indikator sosial komunikasi tampak',
				'Kontak mata, respons sosial, atau komunikasi timbal balik perlu diamati'
			],
			guidance: [
				'Amati cara anak meminta bantuan, merespons nama, berbagi perhatian, dan mengikuti interaksi.',
				'Jangan menyimpulkan autisme hanya dari satu atau dua perilaku.',
				'Cari pola lintas situasi dan perhatikan faktor lingkungan, bahasa, dan kecemasan.'
			],
			classroomStrategies: [
				'Gunakan kalimat singkat, visual, pilihan terbatas, dan contoh interaksi.',
				'Buat pasangan teman sebaya untuk aktivitas singkat yang terstruktur.',
				'Beri waktu transisi dan peringatan sebelum perubahan kegiatan.'
			],
			homeSuggestions: [
				'Latih giliran bermain singkat dengan benda yang disukai anak.',
				'Gunakan pilihan dua benda untuk membantu anak menyampaikan keinginan.',
				'Rayakan respons kecil seperti menoleh, menunjuk, meniru, atau menunggu giliran.'
			],
			followUp: [
				'Sarankan observasi lintas konteks bila pola sosial komunikasi konsisten muncul.',
				'Diskusikan dengan guru pendamping atau ahli perkembangan untuk konfirmasi kebutuhan.'
			]
		},
		'komunikasi-sosial-dan-perilaku-berulang': {
			area: 'komunikasi-sosial-dan-perilaku-berulang',
			title: 'Dukungan komunikasi sosial dan perilaku berulang',
			whenToUse: [
				'Perilaku berulang tampak',
				'Anak sulit fleksibel pada rutinitas atau minat tertentu'
			],
			guidance: [
				'Amati frekuensi, pemicu, fungsi, dan dampak perilaku berulang terhadap belajar.',
				'Jangan melarang semua perilaku berulang; pahami apakah perilaku membantu anak mengatur diri.',
				'Gunakan perubahan bertahap dan dukungan visual untuk transisi.'
			],
			classroomStrategies: [
				'Siapkan jadwal visual dan tanda selesai untuk tiap aktivitas.',
				'Berikan pilihan aktivitas yang terstruktur untuk mengalihkan perilaku yang mengganggu belajar.',
				'Gunakan minat anak sebagai pintu masuk tugas akademik sederhana.'
			],
			homeSuggestions: [
				'Beri rutinitas harian yang dapat diprediksi.',
				'Latih transisi kecil dengan hitungan mundur atau gambar.',
				'Sediakan aktivitas sensorik aman bila membantu anak lebih tenang.'
			],
			followUp: [
				'Catat pemicu perilaku berulang dan strategi yang menurunkan stres anak.',
				'Rujuk diskusi ahli bila perilaku membahayakan diri, orang lain, atau sangat menghambat fungsi.'
			]
		},
		'motorik-fisik': {
			area: 'motorik-fisik',
			title: 'Dukungan asesmen motorik',
			whenToUse: [
				'Tugas motorik belum berhasil',
				'Koordinasi kasar atau halus menjadi area latihan'
			],
			guidance: [
				'Pada asesmen motorik, keberhasilan tugas adalah kekuatan, bukan indikator hambatan.',
				'Tugas yang belum berhasil menjadi area latihan bertahap dan perlu dicoba ulang.',
				'Amati keseimbangan, koordinasi, kekuatan, perencanaan gerak, dan toleransi aktivitas.'
			],
			classroomStrategies: [
				'Pecah gerakan menjadi langkah kecil dengan demonstrasi pelan.',
				'Gunakan alat lebih besar, garis panduan, atau bantuan fisik ringan bila aman.',
				'Mulai dari durasi pendek lalu tambah kesulitan setelah anak berhasil.'
			],
			homeSuggestions: [
				'Latih gerak kasar lewat permainan aman seperti jalan garis, lempar tangkap, atau lompat ringan.',
				'Latih motorik halus lewat meronce besar, plastisin, melipat, atau menjepit benda.',
				'Gunakan latihan singkat dan berhenti bila anak lelah atau frustrasi.'
			],
			followUp: [
				'Ulangi asesmen motorik setelah beberapa sesi latihan.',
				'Sarankan konsultasi bila kegagalan tugas disertai nyeri, kaku, lemah, atau risiko jatuh.'
			]
		}
	}
} satisfies ScreeningReferenceKnowledge;
