const sendSuccess = (res, data = null, statusCode = 200, message = null, meta = null) => {
  const payload = { success: true };
  if (message) payload.message = message;
  if (data !== null) payload.data = data;
  if (meta) payload.meta = meta;
  return res.status(statusCode).json(payload);
};

const sendCreated = (res, data, message = 'Resource created successfully') =>
  sendSuccess(res, data, 201, message);


const sendPaginated = (res, pageResult, pagination) => {
  const { rows, count } = pageResult;
  const { page = 1, limit = 20 } = pagination;

  return sendSuccess(res, rows, 200, null, {
    total: count,
    page: Number(page),
    limit: Number(limit),
    total_pages: Math.ceil(count / limit),
    has_next: page * limit < count,
    has_prev: page > 1,
  });
};

module.exports = { sendSuccess, sendCreated, sendPaginated };
