curl --request GET \
	--url 'https://app.nocodb.com/api/v2/tables/mo841z6i98lde88/records?offset=0&limit=2&where=&viewId=vwbfe7q0umbgmr3c' \
	--header 'xc-token: 7ZI_FivfNL_zfMlMnx5sPEizYmRTJerIqPaMSzfD'


api_token:7ZI_FivfNL_zfMlMnx5sPEizYmRTJerIqPaMSzfD

---


response example：

{
  "list": [
    {
      "pg_id": 180,
      "slug": "not-angry-guy",
      "name": "Not Angry Guy Transl",
      "shortdescription": "Turn frustration int",
      "description": "Ever wondered how to",
      "prompttemplate": "Role setting: You ar"
    },
    {
      "pg_id": 181,
      "slug": "ndakaga",
      "name": "Nd\u0103kaga Translator",
      "shortdescription": "Unleash the power of",
      "description": "Unleash the power of",
      "prompttemplate": "Role setting: You ar"
    }
  ],
  "pageInfo": {
    "totalRows": 25,
    "page": 1,
    "pageSize": 2,
    "isFirstPage": true,
    "isLastPage": false
  },
  "stats": {
    "dbQueryTime": "70.390"
  }
}


---

