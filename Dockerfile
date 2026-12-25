FROM nginxinc/nginx-unprivileged:1.27-alpine

ENV NGINX_ENVSUBST_FILTER=^CHATBOT_API_KEY$

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY index.html agent.html agent_result.html /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/

EXPOSE 8000
