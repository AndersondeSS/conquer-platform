-- Etapa 8 (nivel A): Pix com a chave do proprio treinador (QR estatico + confirmacao em um clique).
-- So acrescenta: tabela nova, colunas novas e uma funcao. Nada existente e alterado ou apagado.

-- Dados de recebimento (uma linha so). A chave Pix e informacao publica de quem recebe;
-- ficam legiveis para usuarios logados (o aluno precisa dela para gerar o QR) e editaveis so por admin.
CREATE TABLE IF NOT EXISTS pix_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled BOOLEAN NOT NULL DEFAULT false,
  key_type TEXT NOT NULL DEFAULT 'aleatoria' CHECK (key_type IN ('cpf','cnpj','telefone','email','aleatoria')),
  pix_key TEXT NOT NULL DEFAULT '',
  receiver_name TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'MANAUS',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE pix_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS pix_read ON pix_settings;
CREATE POLICY pix_read ON pix_settings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS pix_admin_write ON pix_settings;
CREATE POLICY pix_admin_write ON pix_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
INSERT INTO pix_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- O aluno avisa que pagou; quem da baixa continua sendo o professor.
ALTER TABLE payments ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.claim_payment(p_id uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  UPDATE payments SET claimed_at = NOW()
   WHERE id = p_id AND student_id = public.my_student_id()
     AND status IN ('pending','overdue') AND paid_date IS NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END $$;
REVOKE ALL ON FUNCTION public.claim_payment(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_payment(uuid) TO authenticated;
