// Reviews for faked replies of a destination's review list.

/** A review as the server sends it; the fields given replace the defaults. */
export const review = (fields = {}) => ({
  id: 900001,
  user: 900001,
  user_name: 'Morgan Lee',
  rating: 4,
  title: 'Worth every day',
  body: 'The guide knew every corner, and the food was the best part.',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
  ...fields,
});

/** n different reviews, newest first. */
export const reviewsOf = (n) =>
  Array.from({ length: n }, (_, i) =>
    review({
      id: 900001 + i,
      user: 900001 + i,
      user_name: `Traveller ${i + 1}`,
      title: `Review number ${i + 1}`,
      created_at: new Date(Date.UTC(2026, 10, 30 - i, 10)).toISOString(),
    }),
  );

/** A page of reviews as the server sends it: twelve to a page, with the count of all. */
export const reviewPage = (all, pageSize = 12) => ({
  count: all.length,
  next: all.length > pageSize ? 'http://localhost:8000/api/v1/reviews/?page=2' : null,
  previous: null,
  results: all.slice(0, pageSize),
});

/** A review's date as the list shows it: 11/20/2026. */
export const shownDate = (iso) => new Date(iso).toLocaleDateString('en-US');
