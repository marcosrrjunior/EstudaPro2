export const MAX_PDF_BYTES = 20 * 1024 * 1024;
export interface PdfDocument {
  id: string;
  title: string;
  original_name: string;
  bytes: number;
  subject_id: string | null;
  current_page: number;
  total_pages: number;
  revision: number;
  created_at: string;
  updated_at: string;
}
