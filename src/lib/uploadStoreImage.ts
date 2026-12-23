import { supabase } from '@/integrations/supabase/client';

export async function uploadStoreImage(file: File): Promise<string> {
  const token = localStorage.getItem('admin_token');
  if (!token) throw new Error('Entre no painel para enviar imagens.');
  const body = new FormData();
  body.append('file', file);
  const { data, error } = await supabase.functions.invoke('admin-image', {
    headers: { Authorization: 'Bearer ' + token }, body,
  });
  if (error || !data?.publicUrl) throw new Error('Não foi possível enviar a imagem.');
  return data.publicUrl;
}
