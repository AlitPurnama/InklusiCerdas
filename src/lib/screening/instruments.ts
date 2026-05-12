export type ScreeningResponse = 'yes' | 'no' | 'unobserved';

export type ScreeningItem = {
	id: string;
	text: string;
};

export type ScreeningSection = {
	id: string;
	title: string;
	icon: 'eye' | 'ear' | 'brain' | 'accessibility' | 'puzzle' | 'activity' | 'hand';
	items: ScreeningItem[];
};

export const observationSections: ScreeningSection[] = [
	{
		id: 'penglihatan',
		title: 'Hambatan Penglihatan',
		icon: 'eye',
		items: [
			{ id: 'penglihatan-1', text: 'Respons terhadap rangsang visual belum tampak.' },
			{ id: 'penglihatan-2', text: 'Kesulitan mengenali orang pada jarak 6 meter.' },
			{ id: 'penglihatan-3', text: 'Kerusakan nyata pada kedua bola mata.' },
			{ id: 'penglihatan-4', text: 'Sering meraba-raba atau tersandung waktu berjalan.' },
			{
				id: 'penglihatan-5',
				text: 'Mengalami kesulitan mengambil benda kecil di dekatnya.'
			},
			{
				id: 'penglihatan-6',
				text: 'Bagian bola mata yang hitam berwarna keruh, bersisik, atau kering.'
			},
			{ id: 'penglihatan-7', text: 'Pandangan hebat pada kedua bola mata.' },
			{ id: 'penglihatan-8', text: 'Mata bergoyang terus.' }
		]
	},
	{
		id: 'pendengaran',
		title: 'Hambatan Pendengaran',
		icon: 'ear',
		items: [
			{ id: 'pendengaran-1', text: 'Respons terhadap suara belum tampak secara konsisten.' },
			{ id: 'pendengaran-2', text: 'Terlambat perkembangan bahasa.' },
			{ id: 'pendengaran-3', text: 'Sering menggunakan isyarat dalam berkomunikasi.' },
			{ id: 'pendengaran-4', text: 'Kurang atau tidak tanggap bila diajak bicara.' },
			{ id: 'pendengaran-5', text: 'Ucapan kata tidak jelas.' },
			{ id: 'pendengaran-6', text: 'Kualitas suara aneh atau monoton.' },
			{ id: 'pendengaran-7', text: 'Sering memiringkan kepala dalam usaha mendengar.' },
			{ id: 'pendengaran-8', text: 'Banyak perhatian terhadap getaran.' },
			{ id: 'pendengaran-9', text: "Keluar cairan 'nanah' dari kedua telinga." }
		]
	},
	{
		id: 'berpikir',
		title: 'Hambatan Berpikir',
		icon: 'brain',
		items: [
			{
				id: 'berpikir-1',
				text: 'Penampilan fisik tidak seimbang, misalnya kepala terlalu kecil atau besar.'
			},
			{ id: 'berpikir-2', text: 'Kemandirian mengurus diri belum sesuai usia.' },
			{ id: 'berpikir-3', text: 'Perkembangan bicara atau bahasa terlambat.' },
			{
				id: 'berpikir-4',
				text: 'Perhatian terhadap lingkungan belum tampak atau sangat terbatas.'
			},
			{ id: 'berpikir-5', text: 'Koordinasi gerakan kurang atau sering tidak terkendali.' },
			{ id: 'berpikir-6', text: 'Sering keluar ludah atau cairan dari mulut.' }
		]
	},
	{
		id: 'fisik',
		title: 'Hambatan Fisik',
		icon: 'accessibility',
		items: [
			{ id: 'fisik-1', text: 'Anggota gerak tubuh kaku, lemah, atau lumpuh.' },
			{
				id: 'fisik-2',
				text: 'Kesulitan melakukan gerakan secara lengkap, lentur, atau terkendali.'
			},
			{
				id: 'fisik-3',
				text: 'Terdapat bagian anggota gerak yang tidak lengkap atau lebih kecil dari biasanya.'
			},
			{ id: 'fisik-4', text: 'Terdapat perbedaan bentuk atau fungsi pada alat gerak.' },
			{ id: 'fisik-5', text: 'Jari tangan kaku dan tidak dapat menggenggam.' },
			{
				id: 'fisik-6',
				text: 'Kesulitan saat berdiri, berjalan, atau duduk, serta menunjukkan sikap tubuh tidak normal.'
			},
			{ id: 'fisik-7', text: 'Hiperaktif atau tidak dapat tenang.' }
		]
	},
	{
		id: 'autisme',
		title: 'Komunikasi Sosial dan Perilaku',
		icon: 'puzzle',
		items: [
			{ id: 'autisme-1', text: 'Suka menirukan suara atau instruksi.' },
			{ id: 'autisme-2', text: 'Bicara sendiri dengan kata-kata yang belum biasa.' },
			{ id: 'autisme-3', text: 'Menghindari kontak mata.' },
			{ id: 'autisme-4', text: 'Senang membariskan benda-benda.' },
			{ id: 'autisme-5', text: 'Senang tiduran di lantai.' },
			{ id: 'autisme-6', text: 'Senang mengibas-ngibaskan tangan.' },
			{ id: 'autisme-7', text: 'Perilaku merusak benda muncul saat observasi.' },
			{ id: 'autisme-8', text: 'Sering memutar atau menggelengkan kepala.' }
		]
	}
];

export const motoricSections: ScreeningSection[] = [
	{
		id: 'motorik-kasar',
		title: 'Motorik Kasar',
		icon: 'activity',
		items: [
			{ id: 'motorik-kasar-1', text: 'Berjalan menyusuri rute yang disiapkan di lantai.' },
			{ id: 'motorik-kasar-2', text: 'Berjalan mundur ke belakang sejauh 2 meter.' },
			{ id: 'motorik-kasar-3', text: 'Berjalan cepat sejauh 2 meter.' },
			{ id: 'motorik-kasar-4', text: 'Berlari maju ke depan sejauh 2 meter.' },
			{ id: 'motorik-kasar-5', text: 'Berlari mundur sejauh 1 meter.' },
			{ id: 'motorik-kasar-6', text: 'Menirukan gerakan melompat kanguru sejauh 2 meter.' },
			{ id: 'motorik-kasar-7', text: 'Melompat ke belakang sejauh 1 meter.' },
			{
				id: 'motorik-kasar-8',
				text: 'Melakukan gerakan lompat tali sebanyak 10 kali secara bergantian.'
			}
		]
	},
	{
		id: 'motorik-halus',
		title: 'Motorik Halus',
		icon: 'hand',
		items: [
			{ id: 'motorik-halus-1', text: 'Melipat kertas berbentuk segitiga.' },
			{
				id: 'motorik-halus-2',
				text: 'Membuat bentuk rumah sederhana dari susunan balok.'
			},
			{
				id: 'motorik-halus-3',
				text: 'Menyusun balok mainan dalam waktu 5 menit sesuai contoh.'
			},
			{
				id: 'motorik-halus-4',
				text: 'Menyusun kembali mainan dalam kotak sesuai bentuk semula.'
			},
			{
				id: 'motorik-halus-5',
				text: 'Membuat bentuk dari plastisin, seperti meja, kotak, perahu, bunga, atau binatang.'
			},
			{ id: 'motorik-halus-6', text: 'Diminta membuat bentuk bebas dari plastisin.' },
			{ id: 'motorik-halus-7', text: 'Menebali dua tali dengan simpul.' },
			{ id: 'motorik-halus-8', text: 'Mengaitkan tali pada pensil.' }
		]
	}
];

export const allScreeningSections = [...observationSections, ...motoricSections];
