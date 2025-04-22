
token: (请放到环境变量中)7ZI_FivfNL_zfMlMnx5sPEizYmRTJerIqPaMSzfD
endpoint: (请放到环境变量中) 

curl --request GET \
	--url 'https://app.nocodb.com/api/v2/tables/mfxs5e70utzlxwu/records?offset=0&limit=25&where=&viewId=vwquqrtw31s3bhgb' \
	--header 'xc-token: CREATE_YOUR_API_TOKEN_FROM https://app.nocodb.com/#/account/tokens'


# NocoDB API 联调记录

## 写入数据

POST /api/v2/tables/mfxs5e70utzlxwu/records

请求体：
```json
{
  "email": "test@example.com",
  "title": "测试标题",
  "description": "这是一条假数据",
  "rules": "无",
  "is_pass": true
}
```

返回：
```json
{
  "Id": 3
}
```

---

## 读取数据

GET /api/v2/tables/mfxs5e70utzlxwu/records?offset=0&limit=25&where=&viewId=vwquqrtw31s3bhgb

返回：
```json
{
  "list": [
    {"Id":1,"email":null,"title":null,"description":null,"rules":null,"is_pass":false},
    {"Id":2,"email":null,"title":null,"description":null,"rules":null,"is_pass":false},
    {"Id":3,"email":"test@example.com","title":"测试标题","description":"这是一条假数据","rules":"无","is_pass":true}
  ],
  "pageInfo": {
    "totalRows": 3,
    "page": 1,
    "pageSize": 25,
    "isFirstPage": true,
    "isLastPage": true
  },
  "stats": {
    "dbQueryTime": "2.655"
  }
}
```

---

## mzpwildn4vo3mz8 表联调

### 写入数据

POST /api/v2/tables/mzpwildn4vo3mz8/records

请求体：
```json
{
  "email": "reply@example.com",
  "reply_content": "自动回复内容",
  "from_url": "https://example.com",
  "is_pass": true
}
```

返回：
```json
{
  "Id": 3
}
```

### 读取数据

GET /api/v2/tables/mzpwildn4vo3mz8/records?offset=0&limit=25&where=&viewId=vw7fr7bztfczo3k9

返回：
```json
{
  "list": [
    {"Id":1,"email":null,"reply_content":null,"from_url":null,"is_pass":false},
    {"Id":2,"email":null,"reply_content":null,"from_url":null,"is_pass":false},
    {"Id":3,"email":"reply@example.com","reply_content":"自动回复内容","from_url":"https://example.com","is_pass":true}
  ],
  "pageInfo": {
    "totalRows": 3,
    "page": 1,
    "pageSize": 25,
    "isFirstPage": true,
    "isLastPage": true
  },
  "stats": {
    "dbQueryTime": "1.830"
  }
}
``` 