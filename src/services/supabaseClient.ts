import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY belum diatur di file .env');
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '');

export interface PhotoRecord {
  id?: string;
  code: string;
  album: string;
  price: number;
  preview_url: string;
  created_at?: string;
}

export interface OrderRecord {
  id?: string;
  client_name: string;
  client_contact: string;
  payment_method: string;
  total_price: number;
  photo_codes: string[];
  status: 'Menunggu Verifikasi' | 'Lunas - Perlu Kirim Hi-Res' | 'Terkirim';
  created_at?: string;
}

// Upload file gambar preview (Base64/Blob/File) ke bucket 'previews' dan kembalikan URL publiknya
export async function uploadPreviewImage(file: File | Blob, fileName: string): Promise<string> {
  const cleanName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const { error: uploadError } = await supabase.storage
    .from('previews')
    .upload(cleanName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal upload preview: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from('previews').getPublicUrl(cleanName);
  return data.publicUrl;
}

// Simpan data foto preview ke tabel photos
export async function savePhotoToDb(photo: PhotoRecord): Promise<PhotoRecord> {
  const { data, error } = await supabase
    .from('photos')
    .insert([photo])
    .select()
    .single();

  if (error) {
    throw new Error(`Gagal menyimpan foto: ${error.message}`);
  }
  return data;
}

// Ambil semua foto preview
export async function fetchPhotosFromDb(): Promise<PhotoRecord[]> {
  const { data, error } = await supabase
    .from('photos')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Gagal memuat foto: ${error.message}`);
  }
  return data || [];
}

// Simpan pesanan baru dari klien ke tabel orders
export async function createOrderInDb(order: OrderRecord): Promise<OrderRecord> {
  const { data, error } = await supabase
    .from('orders')
    .insert([order])
    .select()
    .single();

  if (error) {
    throw new Error(`Gagal membuat pesanan: ${error.message}`);
  }
  return data;
}

// Ambil semua pesanan
export async function fetchOrdersFromDb(): Promise<OrderRecord[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Gagal memuat pesanan: ${error.message}`);
  }
  return data || [];
}

// Perbarui status pesanan (misal: Lunas atau Terkirim)
export async function updateOrderStatusInDb(
  orderId: string,
  status: OrderRecord['status']
): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', orderId);

  if (error) {
    throw new Error(`Gagal mengubah status pesanan: ${error.message}`);
  }
}