import {z} from 'zod';
import {pdfColorSchema} from './pdf-annotations';

export const colorChange=z.object({
 op:z.literal('color'),color:pdfColorSchema,
 items:z.array(z.object({id:z.string().uuid(),revision:z.number().int().nonnegative()}).strict()).min(1).max(30)
}).strict();

// One statement: reject the whole selection if any highlight was changed or removed.
export const colorUpdateSql=`WITH targets AS MATERIALIZED (
 SELECT a.id FROM json_each(?) AS j
 JOIN pdf_annotations a ON a.id=json_extract(j.value,'$.id')
 JOIN pdf_documents d ON d.id=a.pdf_id AND d.user_id=a.user_id
 WHERE a.user_id=? AND a.kind='highlight' AND a.revision=json_extract(j.value,'$.revision')
 GROUP BY a.id
)
UPDATE pdf_annotations
 SET data=json_set(data,'$.color',?),revision=revision+1,updated_at=?
 WHERE id IN (SELECT id FROM targets) AND (SELECT count(*) FROM targets)=?`;
