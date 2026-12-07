-- 002: tables and columns needed to PLAY a case (progress, accusation, chat).

-- 1. Which clues THIS player found (per game, not per case).
--    Before, "discovered" sat on the evidence row, so two players on the
--    same case would have shared progress. A join table fixes that.
CREATE TABLE investigation_evidence (
    investigation_id UUID NOT NULL REFERENCES investigations(id) ON DELETE CASCADE,
    evidence_id UUID NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
    discovered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Composite primary key: the same clue can't be recorded twice per game.
    PRIMARY KEY (investigation_id, evidence_id)
);

-- Replaced by investigation_evidence above.
ALTER TABLE evidence DROP COLUMN discovered;

-- 2. Game progress and the final accusation.
ALTER TABLE investigations
    ADD COLUMN searched_location_ids UUID[] NOT NULL DEFAULT '{}',
    ADD COLUMN accused_motive TEXT,
    ADD COLUMN accused_method TEXT,
    ADD CONSTRAINT investigations_status_check
        CHECK (status IN ('ACTIVE', 'SOLVED', 'FAILED'));

-- 3. Chat belongs to a game, and we need to know who said each line.
ALTER TABLE dialogue_messages
    ADD COLUMN investigation_id UUID REFERENCES investigations(id) ON DELETE CASCADE,
    ADD COLUMN sender TEXT NOT NULL DEFAULT 'CHARACTER'
        CHECK (sender IN ('PLAYER', 'CHARACTER'));

-- Loading one game's chat in order stays fast as the table grows.
CREATE INDEX idx_dialogue_investigation
    ON dialogue_messages(investigation_id, created_at);
