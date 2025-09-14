(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-PREFERENCE u101)
(define-constant ERR-INVALID-AID-TYPE u102)
(define-constant ERR-INVALID-LOCATION u103)
(define-constant ERR-INVALID-URGENCY u104)
(define-constant ERR-INVALID-SCORE-THRESH u105)
(define-constant ERR-MATCH-ALREADY-EXISTS u106)
(define-constant ERR-MATCH-NOT-FOUND u107)
(define-constant ERR-INVALID-TIMESTAMP u108)
(define-constant ERR-PROFILE-NOT-FOUND u109)
(define-constant ERR-REQUEST-NOT-FOUND u110)
(define-constant ERR-INVALID-MATCH-STATUS u111)
(define-constant ERR-MAX-MATCHES-EXCEEDED u112)
(define-constant ERR-INVALID-UPDATE-PARAM u113)
(define-constant ERR-AUTHORITY-NOT-VERIFIED u114)
(define-constant ERR-INVALID-DONOR-ID u115)
(define-constant ERR-INVALID-BENEF-ID u116)
(define-constant ERR-INVALID-REQUEST-ID u117)
(define-constant ERR-INVALID-MATCH-SCORE u118)
(define-constant ERR-INVALID-EXPIRY u119)
(define-constant ERR-INVALID-CATEGORY u120)

(define-data-var next-match-id uint u0)
(define-data-var max-matches uint u10000)
(define-data-var match-fee uint u500)
(define-data-var authority-contract (optional principal) none)
(define-data-var score-threshold uint u50)
(define-data-var default-expiry uint u144)

(define-map matches
  uint
  {
    donor-id: principal,
    beneficiary-id: principal,
    request-id: uint,
    match-score: uint,
    timestamp: uint,
    status: bool,
    aid-type: (string-utf8 50),
    location: (string-utf8 100),
    urgency: uint,
    expiry: uint,
    category: (string-utf8 50)
  }
)

(define-map matches-by-donor principal (list 100 uint))
(define-map matches-by-benef principal (list 100 uint))
(define-map matches-by-request uint (list 100 uint))

(define-read-only (get-match (id uint))
  (map-get? matches id)
)

(define-read-only (get-matches-by-donor (donor principal))
  (map-get? matches-by-donor donor)
)

(define-read-only (get-matches-by-benef (benef principal))
  (map-get? matches-by-benef benef)
)

(define-read-only (get-matches-by-request (req-id uint))
  (map-get? matches-by-request req-id)
)

(define-private (validate-preference (pref (string-utf8 100)))
  (if (and (> (len pref) u0) (<= (len pref) u100))
      (ok true)
      (err ERR-INVALID-PREFERENCE))
)

(define-private (validate-aid-type (atype (string-utf8 50)))
  (if (or (is-eq atype "medical") (is-eq atype "educational") (is-eq atype "disaster"))
      (ok true)
      (err ERR-INVALID-AID-TYPE))
)

(define-private (validate-location (loc (string-utf8 100)))
  (if (and (> (len loc) u0) (<= (len loc) u100))
      (ok true)
      (err ERR-INVALID-LOCATION))
)

(define-private (validate-urgency (urg uint))
  (if (and (>= urg u1) (<= urg u10))
      (ok true)
      (err ERR-INVALID-URGENCY))
)

(define-private (validate-score (score uint))
  (if (and (>= score u0) (<= score u100))
      (ok true)
      (err ERR-INVALID-MATCH-SCORE))
)

(define-private (validate-expiry (exp uint))
  (if (> exp block-height)
      (ok true)
      (err ERR-INVALID-EXPIRY))
)

(define-private (validate-category (cat (string-utf8 50)))
  (if (or (is-eq cat "health") (is-eq cat "education") (is-eq cat "relief"))
      (ok true)
      (err ERR-INVALID-CATEGORY))
)

(define-private (validate-principal (p principal))
  (if (not (is-eq p 'SP000000000000000000002Q6VF78))
      (ok true)
      (err ERR-NOT-AUTHORIZED))
)

(define-private (validate-id (id uint))
  (if (> id u0)
      (ok true)
      (err ERR-INVALID-REQUEST-ID))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (try! (validate-principal contract-principal))
    (asserts! (is-none (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (set-score-threshold (new-thresh uint))
  (begin
    (try! (validate-score new-thresh))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set score-threshold new-thresh)
    (ok true)
  )
)

(define-public (set-match-fee (new-fee uint))
  (begin
    (asserts! (>= new-fee u0) (err ERR-INVALID-UPDATE-PARAM))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set match-fee new-fee)
    (ok true)
  )
)

(define-public (set-default-expiry (new-exp uint))
  (begin
    (try! (validate-expiry new-exp))
    (asserts! (is-some (var-get authority-contract)) (err ERR-AUTHORITY-NOT-VERIFIED))
    (var-set default-expiry new-exp)
    (ok true)
  )
)

(define-public (create-match
  (donor principal)
  (benef principal)
  (req-id uint)
  (score uint)
  (atype (string-utf8 50))
  (loc (string-utf8 100))
  (urg uint)
  (cat (string-utf8 50))
)
  (let (
        (next-id (var-get next-match-id))
        (current-max (var-get max-matches))
        (authority (var-get authority-contract))
        (exp (+ block-height (var-get default-expiry)))
      )
    (asserts! (< next-id current-max) (err ERR-MAX-MATCHES-EXCEEDED))
    (try! (validate-principal donor))
    (try! (validate-principal benef))
    (try! (validate-id req-id))
    (try! (validate-score score))
    (try! (validate-aid-type atype))
    (try! (validate-location loc))
    (try! (validate-urgency urg))
    (try! (validate-category cat))
    (asserts! (>= score (var-get score-threshold)) (err ERR-INVALID-SCORE_THRESH))
    (let ((authority-recipient (unwrap! authority (err ERR-AUTHORITY-NOT-VERIFIED))))
      (try! (stx-transfer? (var-get match-fee) tx-sender authority-recipient))
    )
    (map-set matches next-id
      {
        donor-id: donor,
        beneficiary-id: benef,
        request-id: req-id,
        match-score: score,
        timestamp: block-height,
        status: true,
        aid-type: atype,
        location: loc,
        urgency: urg,
        expiry: exp,
        category: cat
      }
    )
    (map-set matches-by-donor donor (cons next-id (default-to (list) (map-get? matches-by-donor donor))))
    (map-set matches-by-benef benef (cons next-id (default-to (list) (map-get? matches-by-benef benef))))
    (map-set matches-by-request req-id (cons next-id (default-to (list) (map-get? matches-by-request req-id))))
    (var-set next-match-id (+ next-id u1))
    (print { event: "match-created", id: next-id })
    (ok next-id)
  )
)

(define-public (update-match-status (match-id uint) (new-status bool))
  (let ((match (map-get? matches match-id)))
    (match match
      m
        (begin
          (asserts! (or (is-eq (get donor-id m) tx-sender) (is-eq (get beneficiary-id m) tx-sender)) (err ERR-NOT-AUTHORIZED))
          (asserts! (not (is-eq (get status m) new-status)) (err ERR-INVALID-MATCH-STATUS))
          (map-set matches match-id (merge m { status: new-status, timestamp: block-height }))
          (print { event: "match-updated", id: match-id, status: new-status })
          (ok true)
        )
      (err ERR-MATCH-NOT-FOUND)
    )
  )
)

(define-public (expire-match (match-id uint))
  (let ((match (map-get? matches match-id)))
    (match match
      m
        (begin
          (asserts! (> block-height (get expiry m)) (err ERR-INVALID-EXPIRY))
          (map-set matches match-id (merge m { status: false }))
          (print { event: "match-expired", id: match-id })
          (ok true)
        )
      (err ERR-MATCH-NOT-FOUND)
    )
  )
)

(define-public (get-match-count)
  (ok (var-get next-match-id))
)

(define-public (check-match-existence (donor principal) (benef principal) (req-id uint))
  (let ((donor-matches (default-to (list) (map-get? matches-by-donor donor))))
    (ok (is-some (index-of? donor-matches (fold find-match-id donor-matches u0))))
  )
)

(define-private (find-match-id (mid uint) (acc uint))
  (let ((m (unwrap-panic (map-get? matches mid))))
    (if (and (is-eq (get beneficiary-id m) benef) (is-eq (get request-id m) req-id))
        mid
        acc
    )
  )
)